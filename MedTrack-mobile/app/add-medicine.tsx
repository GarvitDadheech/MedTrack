import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  TouchableOpacity,
  Alert,
  Modal,
} from 'react-native';
import Toast from 'react-native-toast-message';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import Input from '@/components/ui/Input';
import Button from '@/components/ui/Button';
import Card from '@/components/ui/Card';
import { Colors, Typography, Spacing } from '@/constants/theme';
import ApiService from '@/services/api';
import NotificationService from '@/services/notifications';
import { useAppDispatch } from '@/store/hooks';
import { addMedicine } from '@/store/slices/medicineSlice';
import * as Haptics from 'expo-haptics';

export default function AddMedicineScreen() {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const [loading, setLoading] = useState(false);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showTimePicker, setShowTimePicker] = useState(false);
  const [selectedDate, setSelectedDate] = useState(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0); // Set to start of day
    return today;
  });
  const [selectedHour, setSelectedHour] = useState(9); // 1-12 for display
  const [selectedMinute, setSelectedMinute] = useState(0);
  const [selectedAmPm, setSelectedAmPm] = useState<'AM' | 'PM'>('AM');
  const yearScrollRef = useRef<ScrollView>(null);
  const monthScrollRef = useRef<ScrollView>(null);
  const dayScrollRef = useRef<ScrollView>(null);
  const hourScrollRef = useRef<ScrollView>(null);
  const minuteScrollRef = useRef<ScrollView>(null);
  const [formData, setFormData] = useState({
    name: '',
    dosage: '',
    frequency: 'once_daily' as 'once_daily' | 'twice_daily' | 'custom',
    custom_times: [] as string[],
    start_date: '',
    duration_days: '',
  });
  const [errors, setErrors] = useState<Record<string, string>>({});

  const validate = () => {
    const newErrors: Record<string, string> = {};

    if (!formData.name.trim()) {
      newErrors.name = 'Medicine name is required';
    }
    if (!formData.dosage.trim()) {
      newErrors.dosage = 'Dosage is required';
    }
    if (!formData.start_date) {
      newErrors.start_date = 'Start date is required';
    }
    if (!formData.duration_days || parseInt(formData.duration_days) <= 0) {
      newErrors.duration_days = 'Valid duration is required';
    }
    if (formData.frequency === 'custom' && formData.custom_times.length === 0) {
      newErrors.custom_times = 'At least one custom time is required';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async () => {
    if (!validate()) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      return;
    }

    try {
      setLoading(true);
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

      // Dispatch the thunk which will make the API call
      const result = await dispatch(addMedicine({
        name: formData.name.trim(),
        dosage: formData.dosage.trim(),
        frequency: formData.frequency,
        custom_times: formData.frequency === 'custom' ? formData.custom_times : undefined,
        start_date: formData.start_date,
        duration_days: parseInt(formData.duration_days),
      }));

      // Only proceed if the API call was successful
      if (addMedicine.fulfilled.match(result)) {
        const medicine = result.payload;

        // Schedule notifications
        const times =
          formData.frequency === 'custom'
            ? formData.custom_times
            : formData.frequency === 'once_daily'
            ? ['09:00']
            : ['09:00', '21:00'];

        // Parse start_date as local date (IST) - YYYY-MM-DD format
        // Split and create date to avoid UTC parsing issues
        const [year, month, day] = formData.start_date.split('-').map(Number);
        const startDate = new Date(year, month - 1, day); // month is 0-indexed
        startDate.setHours(0, 0, 0, 0); // Set to start of day in local timezone
        
        const endDate = new Date(startDate);
        endDate.setDate(endDate.getDate() + parseInt(formData.duration_days) - 1);
        endDate.setHours(23, 59, 59, 999); // Set to end of day

        await NotificationService.scheduleMedicineNotifications(
          medicine.id,
          formData.name,
          formData.dosage,
          times,
          startDate,
          endDate
        );

        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        router.back();
      } else {
        // The thunk was rejected, error is already set in Redux state
        throw new Error(result.payload as string || 'Failed to create medicine');
      }
    } catch (error) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      Toast.show({
        type: 'error',
        text1: 'Error',
        text2: error instanceof Error ? error.message : 'Failed to create medicine',
        position: 'top',
      });
    } finally {
      setLoading(false);
    }
  };

  const openTimePicker = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    // Default to 9 AM
    setSelectedHour(9);
    setSelectedMinute(0);
    setSelectedAmPm('AM');
    setShowTimePicker(true);
    // Scroll to selected values after modal opens
    setTimeout(() => {
      hourScrollRef.current?.scrollTo({ y: (9 - 1) * 50, animated: true }); // 9 is index 8 (0-indexed from 1)
      minuteScrollRef.current?.scrollTo({ y: 0, animated: true });
    }, 100);
  };

  const confirmTime = () => {
    // Convert 12-hour format to 24-hour format for storage
    let hour24 = selectedHour;
    if (selectedAmPm === 'PM' && selectedHour !== 12) {
      hour24 = selectedHour + 12;
    } else if (selectedAmPm === 'AM' && selectedHour === 12) {
      hour24 = 0;
    }
    
    const timeString = `${String(hour24).padStart(2, '0')}:${String(selectedMinute).padStart(2, '0')}`;
    
    // Check if time already exists
    if (formData.custom_times.includes(timeString)) {
      Toast.show({
        type: 'error',
        text1: 'Duplicate Time',
        text2: 'This time is already added',
        position: 'top',
      });
      return;
    }

    setFormData({
      ...formData,
      custom_times: [...formData.custom_times, timeString].sort(),
    });
    setShowTimePicker(false);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  };

  const cancelTimePicker = () => {
    setShowTimePicker(false);
  };

  const changeHour = (delta: number) => {
    const newHour = selectedHour + delta;
    if (newHour >= 1 && newHour <= 12) {
      setSelectedHour(newHour);
    }
  };

  const changeMinute = (delta: number) => {
    const newMinute = selectedMinute + delta;
    if (newMinute >= 0 && newMinute <= 59) {
      setSelectedMinute(newMinute);
    }
  };

  const removeCustomTime = (index: number) => {
    setFormData({
      ...formData,
      custom_times: formData.custom_times.filter((_, i) => i !== index),
    });
  };

  const formatTimeDisplay = (time24: string): string => {
    // Convert 24-hour format (HH:mm) to 12-hour format (h:mm AM/PM)
    const [hours, minutes] = time24.split(':').map(Number);
    const hour12 = hours === 0 ? 12 : hours > 12 ? hours - 12 : hours;
    const amPm = hours >= 12 ? 'PM' : 'AM';
    return `${hour12}:${String(minutes).padStart(2, '0')} ${amPm}`;
  };

  const formatDate = (date: Date): string => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  };

  const formatDateDisplay = (dateString: string): string => {
    if (!dateString) return '';
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  };

  const openDatePicker = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    let dateToUse: Date;
    if (formData.start_date) {
      dateToUse = new Date(formData.start_date);
    } else {
      // Default to today's date
      dateToUse = new Date();
      dateToUse.setHours(0, 0, 0, 0); // Set to start of day
    }
    setSelectedDate(dateToUse);
    setShowDatePicker(true);
    // Scroll to selected values after modal opens
    setTimeout(() => {
      const minYear = getMinDate().getFullYear();
      const yearIndex = dateToUse.getFullYear() - minYear;
      yearScrollRef.current?.scrollTo({ y: yearIndex * 50, animated: true });
      monthScrollRef.current?.scrollTo({ y: dateToUse.getMonth() * 50, animated: true });
      dayScrollRef.current?.scrollTo({ y: (dateToUse.getDate() - 1) * 50, animated: true });
    }, 100);
  };

  const confirmDate = () => {
    const formattedDate = formatDate(selectedDate);
    setFormData({ ...formData, start_date: formattedDate });
    setErrors({ ...errors, start_date: '' });
    setShowDatePicker(false);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  };

  const cancelDatePicker = () => {
    setShowDatePicker(false);
  };

  const changeYear = (delta: number) => {
    const newDate = new Date(selectedDate);
    newDate.setFullYear(newDate.getFullYear() + delta);
    if (isDateValid(newDate)) {
      setSelectedDate(newDate);
    }
  };

  const changeMonth = (delta: number) => {
    const newDate = new Date(selectedDate);
    newDate.setMonth(newDate.getMonth() + delta);
    if (isDateValid(newDate)) {
      setSelectedDate(newDate);
    }
  };

  const changeDay = (delta: number) => {
    const newDate = new Date(selectedDate);
    newDate.setDate(newDate.getDate() + delta);
    if (isDateValid(newDate)) {
      setSelectedDate(newDate);
    }
  };

  const getDaysInMonth = (date: Date) => {
    return new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate();
  };

  const getMinDate = () => {
    // Return today's date at midnight (start of day) to allow selecting today
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return today;
  };

  const isDateValid = (date: Date) => {
    // Compare dates only (not time) - allow today and future dates
    const minDate = getMinDate();
    const dateOnly = new Date(date);
    dateOnly.setHours(0, 0, 0, 0);
    return dateOnly >= minDate;
  };

  return (
    <>
      <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.keyboardView}
        >
          <View style={styles.header}>
            <TouchableOpacity onPress={() => router.back()}>
              <Text style={styles.cancelText}>Cancel</Text>
            </TouchableOpacity>
            <Text style={styles.headerTitle}>Add Medicine</Text>
            <View style={styles.placeholder} />
          </View>

          <ScrollView
            style={styles.scrollView}
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}
          >
            <Card style={styles.card}>
              <Input
                label="Medicine Name"
                placeholder="e.g., Paracetamol"
                value={formData.name}
                onChangeText={(text) => setFormData({ ...formData, name: text })}
                error={errors.name}
              />

              <Input
                label="Dosage"
                placeholder="e.g., 500mg"
                value={formData.dosage}
                onChangeText={(text) => setFormData({ ...formData, dosage: text })}
                error={errors.dosage}
              />

              <View style={styles.section}>
                <Text style={styles.sectionLabel}>Frequency</Text>
                <View style={styles.frequencyOptions}>
                  {(['once_daily', 'twice_daily', 'custom'] as const).map((freq) => (
                    <TouchableOpacity
                      key={freq}
                      style={[
                        styles.frequencyOption,
                        formData.frequency === freq && styles.frequencyOptionActive,
                      ]}
                      onPress={() => setFormData({ ...formData, frequency: freq })}
                    >
                      <Text
                        style={[
                          styles.frequencyOptionText,
                          formData.frequency === freq && styles.frequencyOptionTextActive,
                        ]}
                      >
                        {freq === 'once_daily'
                          ? 'Once Daily'
                          : freq === 'twice_daily'
                          ? 'Twice Daily'
                          : 'Custom'}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>

              {formData.frequency === 'custom' && (
                <View style={styles.section}>
                  <View style={styles.customTimesHeader}>
                    <Text style={styles.sectionLabel}>Custom Times</Text>
                    <TouchableOpacity onPress={openTimePicker}>
                      <Text style={styles.addTimeText}>+ Add Time</Text>
                    </TouchableOpacity>
                  </View>
                  {formData.custom_times.length === 0 ? (
                    <Text style={styles.emptyTimesText}>No times added yet</Text>
                  ) : (
                    formData.custom_times.map((time, index) => (
                      <View key={index} style={styles.customTimeItem}>
                        <Text style={styles.customTimeText}>{formatTimeDisplay(time)}</Text>
                        <TouchableOpacity onPress={() => removeCustomTime(index)}>
                          <Text style={styles.removeTimeText}>Remove</Text>
                        </TouchableOpacity>
                      </View>
                    ))
                  )}
                  {errors.custom_times && (
                    <Text style={styles.errorText}>{errors.custom_times}</Text>
                  )}
                </View>
              )}

              <View style={styles.section}>
                <Text style={styles.sectionLabel}>Start Date</Text>
                <TouchableOpacity
                  style={[
                    styles.datePickerButton,
                    errors.start_date && styles.datePickerButtonError,
                  ]}
                  onPress={openDatePicker}
                  activeOpacity={0.7}
                >
                  <View style={styles.datePickerContent}>
                    <Ionicons
                      name="calendar-outline"
                      size={20}
                      color={formData.start_date ? Colors.text : Colors.textLight}
                    />
                    <Text
                      style={[
                        styles.datePickerText,
                        !formData.start_date && styles.datePickerTextPlaceholder,
                      ]}
                    >
                      {formData.start_date
                        ? formatDateDisplay(formData.start_date)
                        : 'Select start date'}
                    </Text>
                  </View>
                  <Ionicons name="chevron-forward" size={20} color={Colors.textLight} />
                </TouchableOpacity>
                {errors.start_date && (
                  <Text style={styles.errorText}>{errors.start_date}</Text>
                )}
              </View>

              <Input
                label="Duration (days)"
                placeholder="e.g., 7"
                value={formData.duration_days}
                onChangeText={(text) => setFormData({ ...formData, duration_days: text })}
                keyboardType="numeric"
                error={errors.duration_days}
              />
            </Card>

            <Button
              title="Add Medicine"
              onPress={handleSubmit}
              loading={loading}
              size="large"
              style={styles.submitButton}
            />
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>

      <Modal
        visible={showDatePicker}
        transparent={true}
        animationType="slide"
        onRequestClose={cancelDatePicker}
      >
        <TouchableOpacity 
          style={styles.modalOverlay}
          activeOpacity={1}
          onPress={cancelDatePicker}
        >
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <TouchableOpacity onPress={cancelDatePicker} style={styles.modalButton}>
                <Text style={styles.modalButtonText}>Cancel</Text>
              </TouchableOpacity>
              <Text style={styles.modalTitle}>Select Date</Text>
              <TouchableOpacity onPress={confirmDate} style={styles.modalButton}>
                <Text style={[styles.modalButtonText, styles.modalButtonTextPrimary]}>Done</Text>
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.datePickerScrollContainer} showsVerticalScrollIndicator={false}>
              <View style={styles.datePickerContainer}>
                <View style={styles.datePickerColumn}>
                  <Text style={styles.datePickerLabel}>Year</Text>
                  <ScrollView
                    ref={yearScrollRef}
                    style={styles.scrollablePicker}
                    contentContainerStyle={styles.scrollablePickerContent}
                    showsVerticalScrollIndicator={false}
                  >
                    {Array.from({ length: 10 }, (_, i) => {
                      const year = getMinDate().getFullYear() + i;
                      const isSelected = selectedDate.getFullYear() === year;
                      return (
                        <TouchableOpacity
                          key={year}
                          style={[
                            styles.scrollablePickerItem,
                            isSelected && styles.scrollablePickerItemSelected,
                          ]}
                          onPress={() => {
                            const newDate = new Date(selectedDate);
                            newDate.setFullYear(year);
                            if (isDateValid(newDate)) {
                              setSelectedDate(newDate);
                            }
                          }}
                        >
                          <Text
                            style={[
                              styles.scrollablePickerText,
                              isSelected && styles.scrollablePickerTextSelected,
                            ]}
                          >
                            {year}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </ScrollView>
                </View>

                <View style={styles.datePickerColumn}>
                  <Text style={styles.datePickerLabel}>Month</Text>
                  <ScrollView
                    ref={monthScrollRef}
                    style={styles.scrollablePicker}
                    contentContainerStyle={styles.scrollablePickerContent}
                    showsVerticalScrollIndicator={false}
                  >
                    {Array.from({ length: 12 }, (_, i) => {
                      const month = i;
                      const isSelected = selectedDate.getMonth() === month;
                      const monthName = new Date(2024, month, 1).toLocaleDateString('en-US', {
                        month: 'short',
                      });
                      const testDate = new Date(selectedDate);
                      testDate.setMonth(month);
                      const isDisabled = !isDateValid(testDate);
                      return (
                        <TouchableOpacity
                          key={month}
                          style={[
                            styles.scrollablePickerItem,
                            isSelected && styles.scrollablePickerItemSelected,
                            isDisabled && styles.scrollablePickerItemDisabled,
                          ]}
                          onPress={() => {
                            if (!isDisabled) {
                              const newDate = new Date(selectedDate);
                              newDate.setMonth(month);
                              if (isDateValid(newDate)) {
                                setSelectedDate(newDate);
                              }
                            }
                          }}
                          disabled={isDisabled}
                        >
                          <Text
                            style={[
                              styles.scrollablePickerText,
                              isSelected && styles.scrollablePickerTextSelected,
                              isDisabled && styles.scrollablePickerTextDisabled,
                            ]}
                          >
                            {monthName}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </ScrollView>
                </View>

                <View style={styles.datePickerColumn}>
                  <Text style={styles.datePickerLabel}>Day</Text>
                  <ScrollView
                    ref={dayScrollRef}
                    style={styles.scrollablePicker}
                    contentContainerStyle={styles.scrollablePickerContent}
                    showsVerticalScrollIndicator={false}
                  >
                    {Array.from({ length: getDaysInMonth(selectedDate) }, (_, i) => {
                      const day = i + 1;
                      const isSelected = selectedDate.getDate() === day;
                      const testDate = new Date(selectedDate);
                      testDate.setDate(day);
                      const isDisabled = !isDateValid(testDate);
                      return (
                        <TouchableOpacity
                          key={day}
                          style={[
                            styles.scrollablePickerItem,
                            isSelected && styles.scrollablePickerItemSelected,
                            isDisabled && styles.scrollablePickerItemDisabled,
                          ]}
                          onPress={() => {
                            if (!isDisabled) {
                              const newDate = new Date(selectedDate);
                              newDate.setDate(day);
                              if (isDateValid(newDate)) {
                                setSelectedDate(newDate);
                              }
                            }
                          }}
                          disabled={isDisabled}
                        >
                          <Text
                            style={[
                              styles.scrollablePickerText,
                              isSelected && styles.scrollablePickerTextSelected,
                              isDisabled && styles.scrollablePickerTextDisabled,
                            ]}
                          >
                            {day}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </ScrollView>
                </View>
              </View>
            </ScrollView>
          </View>
        </TouchableOpacity>
      </Modal>

      <Modal
        visible={showTimePicker}
        transparent={true}
        animationType="slide"
        onRequestClose={cancelTimePicker}
      >
        <TouchableOpacity 
          style={styles.modalOverlay}
          activeOpacity={1}
          onPress={cancelTimePicker}
        >
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <TouchableOpacity onPress={cancelTimePicker} style={styles.modalButton}>
                <Text style={styles.modalButtonText}>Cancel</Text>
              </TouchableOpacity>
              <Text style={styles.modalTitle}>Select Time</Text>
              <TouchableOpacity onPress={confirmTime} style={styles.modalButton}>
                <Text style={[styles.modalButtonText, styles.modalButtonTextPrimary]}>Done</Text>
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.timePickerScrollContainer} showsVerticalScrollIndicator={false}>
              <View style={styles.timePickerContainer}>
                <View style={styles.timePickerColumn}>
                  <Text style={styles.timePickerLabel}>Hour</Text>
                  <ScrollView
                    ref={hourScrollRef}
                    style={styles.scrollablePicker}
                    contentContainerStyle={styles.scrollablePickerContent}
                    showsVerticalScrollIndicator={false}
                  >
                    {Array.from({ length: 12 }, (_, i) => {
                      const hour = i + 1; // 1-12 for 12-hour format
                      const isSelected = selectedHour === hour;
                      return (
                        <TouchableOpacity
                          key={hour}
                          style={[
                            styles.scrollablePickerItem,
                            isSelected && styles.scrollablePickerItemSelected,
                          ]}
                          onPress={() => setSelectedHour(hour)}
                        >
                          <Text
                            style={[
                              styles.scrollablePickerText,
                              isSelected && styles.scrollablePickerTextSelected,
                            ]}
                          >
                            {hour}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </ScrollView>
                </View>

                <View style={styles.timePickerSeparator}>
                  <Text style={styles.timePickerSeparatorText}>:</Text>
                </View>

                <View style={styles.timePickerColumn}>
                  <Text style={styles.timePickerLabel}>Minute</Text>
                  <ScrollView
                    ref={minuteScrollRef}
                    style={styles.scrollablePicker}
                    contentContainerStyle={styles.scrollablePickerContent}
                    showsVerticalScrollIndicator={false}
                  >
                    {Array.from({ length: 60 }, (_, i) => {
                      const minute = i;
                      const isSelected = selectedMinute === minute;
                      return (
                        <TouchableOpacity
                          key={minute}
                          style={[
                            styles.scrollablePickerItem,
                            isSelected && styles.scrollablePickerItemSelected,
                          ]}
                          onPress={() => setSelectedMinute(minute)}
                        >
                          <Text
                            style={[
                              styles.scrollablePickerText,
                              isSelected && styles.scrollablePickerTextSelected,
                            ]}
                          >
                            {String(minute).padStart(2, '0')}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </ScrollView>
                </View>

                <View style={styles.timePickerColumn}>
                  <Text style={styles.timePickerLabel}>AM/PM</Text>
                  <ScrollView
                    style={styles.scrollablePicker}
                    contentContainerStyle={styles.scrollablePickerContent}
                    showsVerticalScrollIndicator={false}
                  >
                    {(['AM', 'PM'] as const).map((amPm) => {
                      const isSelected = selectedAmPm === amPm;
                      return (
                        <TouchableOpacity
                          key={amPm}
                          style={[
                            styles.scrollablePickerItem,
                            isSelected && styles.scrollablePickerItemSelected,
                          ]}
                          onPress={() => setSelectedAmPm(amPm)}
                        >
                          <Text
                            style={[
                              styles.scrollablePickerText,
                              isSelected && styles.scrollablePickerTextSelected,
                            ]}
                          >
                            {amPm}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </ScrollView>
                </View>
              </View>
            </ScrollView>
          </View>
        </TouchableOpacity>
      </Modal>
      <Toast />
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  keyboardView: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    backgroundColor: Colors.white,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  cancelText: {
    fontFamily: Typography.fontFamily.medium,
    fontSize: Typography.fontSize.md,
    color: Colors.textSecondary,
  },
  headerTitle: {
    fontFamily: Typography.fontFamily.bold,
    fontSize: Typography.fontSize.lg,
    color: Colors.text,
  },
  placeholder: {
    width: 60,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: Spacing.md,
  },
  card: {
    marginBottom: Spacing.md,
  },
  section: {
    marginBottom: Spacing.md,
  },
  sectionLabel: {
    fontFamily: Typography.fontFamily.medium,
    fontSize: Typography.fontSize.sm,
    color: Colors.text,
    marginBottom: Spacing.sm,
  },
  frequencyOptions: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  frequencyOption: {
    flex: 1,
    paddingVertical: Spacing.sm,
    paddingHorizontal: Spacing.md,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.white,
    alignItems: 'center',
  },
  frequencyOptionActive: {
    borderColor: Colors.primary,
    backgroundColor: Colors.primaryLight,
  },
  frequencyOptionText: {
    fontFamily: Typography.fontFamily.medium,
    fontSize: Typography.fontSize.sm,
    color: Colors.textSecondary,
  },
  frequencyOptionTextActive: {
    color: Colors.primary,
  },
  customTimesHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.sm,
  },
  addTimeText: {
    fontFamily: Typography.fontFamily.medium,
    fontSize: Typography.fontSize.sm,
    color: Colors.primary,
  },
  customTimeItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: Spacing.sm,
    backgroundColor: Colors.background,
    borderRadius: 8,
    marginBottom: Spacing.xs,
  },
  customTimeText: {
    fontFamily: Typography.fontFamily.regular,
    fontSize: Typography.fontSize.md,
    color: Colors.text,
  },
  removeTimeText: {
    fontFamily: Typography.fontFamily.medium,
    fontSize: Typography.fontSize.sm,
    color: Colors.error,
  },
  errorText: {
    fontFamily: Typography.fontFamily.regular,
    fontSize: Typography.fontSize.xs,
    color: Colors.error,
    marginTop: Spacing.xs,
  },
  submitButton: {
    marginTop: Spacing.md,
  },
  datePickerButton: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 8,
    backgroundColor: Colors.white,
    minHeight: 52,
  },
  datePickerButtonError: {
    borderColor: Colors.error,
  },
  datePickerContent: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  datePickerText: {
    fontFamily: Typography.fontFamily.regular,
    fontSize: Typography.fontSize.md,
    color: Colors.text,
    marginLeft: Spacing.sm,
  },
  datePickerTextPlaceholder: {
    color: Colors.textLight,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    justifyContent: 'flex-end',
    alignItems: 'center',
  },
  modalContent: {
    backgroundColor: Colors.white,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingBottom: Platform.OS === 'ios' ? 40 : Spacing.xl,
    width: '100%',
    maxHeight: '80%',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 20,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.lg,
    paddingBottom: Spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
    backgroundColor: Colors.white,
  },
  modalButton: {
    paddingVertical: Spacing.xs,
    paddingHorizontal: Spacing.sm,
    minWidth: 60,
  },
  modalButtonText: {
    fontFamily: Typography.fontFamily.medium,
    fontSize: Typography.fontSize.md,
    color: Colors.textSecondary,
  },
  modalButtonTextPrimary: {
    color: Colors.primary,
  },
  modalTitle: {
    fontFamily: Typography.fontFamily.bold,
    fontSize: Typography.fontSize.lg,
    color: Colors.text,
  },
  datePickerScrollContainer: {
    maxHeight: 300,
  },
  datePickerContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingVertical: Spacing.lg,
    paddingHorizontal: Spacing.lg,
  },
  datePickerColumn: {
    flex: 1,
    alignItems: 'center',
  },
  datePickerLabel: {
    fontFamily: Typography.fontFamily.medium,
    fontSize: Typography.fontSize.sm,
    color: Colors.textSecondary,
    marginBottom: Spacing.md,
  },
  scrollablePicker: {
    maxHeight: 200,
    width: '100%',
  },
  scrollablePickerContent: {
    alignItems: 'center',
    paddingVertical: Spacing.md,
  },
  scrollablePickerItem: {
    paddingVertical: Spacing.sm,
    paddingHorizontal: Spacing.md,
    minWidth: 60,
    alignItems: 'center',
    borderRadius: 8,
    marginVertical: 2,
  },
  scrollablePickerItemSelected: {
    backgroundColor: Colors.primaryLight,
  },
  scrollablePickerItemDisabled: {
    opacity: 0.3,
  },
  scrollablePickerText: {
    fontFamily: Typography.fontFamily.regular,
    fontSize: Typography.fontSize.md,
    color: Colors.textSecondary,
  },
  scrollablePickerTextSelected: {
    fontFamily: Typography.fontFamily.bold,
    fontSize: Typography.fontSize.lg,
    color: Colors.primary,
  },
  scrollablePickerTextDisabled: {
    color: Colors.textLight,
  },
  emptyTimesText: {
    fontFamily: Typography.fontFamily.regular,
    fontSize: Typography.fontSize.sm,
    color: Colors.textLight,
    fontStyle: 'italic',
    paddingVertical: Spacing.sm,
  },
  timePickerScrollContainer: {
    maxHeight: 300,
  },
  timePickerContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'flex-start',
    paddingVertical: Spacing.lg,
    paddingHorizontal: Spacing.lg,
  },
  timePickerColumn: {
    flex: 1,
    alignItems: 'center',
  },
  timePickerSeparator: {
    paddingHorizontal: Spacing.md,
    alignItems: 'center',
    justifyContent: 'flex-start',
    paddingTop: Spacing.xl + 20,
  },
  timePickerSeparatorText: {
    fontFamily: Typography.fontFamily.bold,
    fontSize: Typography.fontSize.xxl,
    color: Colors.text,
  },
  timePickerLabel: {
    fontFamily: Typography.fontFamily.medium,
    fontSize: Typography.fontSize.sm,
    color: Colors.textSecondary,
    marginBottom: Spacing.md,
  },
});
