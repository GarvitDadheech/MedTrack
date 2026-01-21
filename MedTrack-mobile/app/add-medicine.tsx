import React, { useState } from 'react';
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
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import Input from '@/components/ui/Input';
import Button from '@/components/ui/Button';
import Card from '@/components/ui/Card';
import { Colors, Typography, Spacing } from '@/constants/theme';
import ApiService from '@/services/api';
import NotificationService from '@/services/notifications';
import * as Haptics from 'expo-haptics';

export default function AddMedicineScreen() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [selectedDate, setSelectedDate] = useState(new Date());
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

      const response = await ApiService.createMedicine({
        name: formData.name.trim(),
        dosage: formData.dosage.trim(),
        frequency: formData.frequency,
        custom_times: formData.frequency === 'custom' ? formData.custom_times : undefined,
        start_date: formData.start_date,
        duration_days: parseInt(formData.duration_days),
      });

      if (response.success) {
        // Schedule notifications
        const times =
          formData.frequency === 'custom'
            ? formData.custom_times
            : formData.frequency === 'once_daily'
            ? ['09:00']
            : ['09:00', '21:00'];

        const startDate = new Date(formData.start_date);
        const endDate = new Date(startDate);
        endDate.setDate(endDate.getDate() + parseInt(formData.duration_days) - 1);

        await NotificationService.scheduleMedicineNotifications(
          response.data.id,
          formData.name,
          formData.dosage,
          times,
          startDate,
          endDate
        );

        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        router.back();
      }
    } catch (error) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      Alert.alert('Error', error instanceof Error ? error.message : 'Failed to create medicine');
    } finally {
      setLoading(false);
    }
  };

  const addCustomTime = () => {
    Alert.prompt(
      'Add Time',
      'Enter time in HH:mm format (e.g., 09:00)',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Add',
          onPress: (time: string | undefined) => {
            if (time && /^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/.test(time)) {
              setFormData({
                ...formData,
                custom_times: [...formData.custom_times, time],
              });
            } else {
              Alert.alert('Invalid Format', 'Please enter time in HH:mm format');
            }
          },
        },
      ],
      'plain-text'
    );
  };

  const removeCustomTime = (index: number) => {
    setFormData({
      ...formData,
      custom_times: formData.custom_times.filter((_, i) => i !== index),
    });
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
    const dateToUse = formData.start_date ? new Date(formData.start_date) : new Date();
    setSelectedDate(dateToUse);
    setShowDatePicker(true);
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
    if (newDate >= new Date()) {
      setSelectedDate(newDate);
    }
  };

  const changeMonth = (delta: number) => {
    const newDate = new Date(selectedDate);
    newDate.setMonth(newDate.getMonth() + delta);
    if (newDate >= new Date()) {
      setSelectedDate(newDate);
    }
  };

  const changeDay = (delta: number) => {
    const newDate = new Date(selectedDate);
    newDate.setDate(newDate.getDate() + delta);
    if (newDate >= new Date()) {
      setSelectedDate(newDate);
    }
  };

  const getDaysInMonth = (date: Date) => {
    return new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate();
  };

  const getMinDate = () => {
    return new Date();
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
                    <TouchableOpacity onPress={addCustomTime}>
                      <Text style={styles.addTimeText}>+ Add Time</Text>
                    </TouchableOpacity>
                  </View>
                  {formData.custom_times.map((time, index) => (
                    <View key={index} style={styles.customTimeItem}>
                      <Text style={styles.customTimeText}>{time}</Text>
                      <TouchableOpacity onPress={() => removeCustomTime(index)}>
                        <Text style={styles.removeTimeText}>Remove</Text>
                      </TouchableOpacity>
                    </View>
                  ))}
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

            <View style={styles.datePickerContainer}>
              <View style={styles.datePickerColumn}>
                <Text style={styles.datePickerLabel}>Year</Text>
                <View style={styles.datePickerControls}>
                  <TouchableOpacity
                    onPress={() => changeYear(-1)}
                    style={styles.datePickerArrow}
                    disabled={selectedDate.getFullYear() <= getMinDate().getFullYear()}
                  >
                    <Ionicons
                      name="chevron-up"
                      size={24}
                      color={
                        selectedDate.getFullYear() <= getMinDate().getFullYear()
                          ? Colors.textLight
                          : Colors.text
                      }
                    />
                  </TouchableOpacity>
                  <Text style={styles.datePickerValue}>{selectedDate.getFullYear()}</Text>
                  <TouchableOpacity onPress={() => changeYear(1)} style={styles.datePickerArrow}>
                    <Ionicons name="chevron-down" size={24} color={Colors.text} />
                  </TouchableOpacity>
                </View>
              </View>

              <View style={styles.datePickerColumn}>
                <Text style={styles.datePickerLabel}>Month</Text>
                <View style={styles.datePickerControls}>
                  <TouchableOpacity
                    onPress={() => changeMonth(-1)}
                    style={styles.datePickerArrow}
                    disabled={
                      selectedDate.getFullYear() === getMinDate().getFullYear() &&
                      selectedDate.getMonth() <= getMinDate().getMonth()
                    }
                  >
                    <Ionicons
                      name="chevron-up"
                      size={24}
                      color={
                        selectedDate.getFullYear() === getMinDate().getFullYear() &&
                        selectedDate.getMonth() <= getMinDate().getMonth()
                          ? Colors.textLight
                          : Colors.text
                      }
                    />
                  </TouchableOpacity>
                  <Text style={styles.datePickerValue}>
                    {selectedDate.toLocaleDateString('en-US', { month: 'short' })}
                  </Text>
                  <TouchableOpacity onPress={() => changeMonth(1)} style={styles.datePickerArrow}>
                    <Ionicons name="chevron-down" size={24} color={Colors.text} />
                  </TouchableOpacity>
                </View>
              </View>

              <View style={styles.datePickerColumn}>
                <Text style={styles.datePickerLabel}>Day</Text>
                <View style={styles.datePickerControls}>
                  <TouchableOpacity
                    onPress={() => changeDay(-1)}
                    style={styles.datePickerArrow}
                    disabled={
                      selectedDate.getTime() <= getMinDate().getTime() ||
                      selectedDate.getDate() === 1
                    }
                  >
                    <Ionicons
                      name="chevron-up"
                      size={24}
                      color={
                        selectedDate.getTime() <= getMinDate().getTime() ||
                        selectedDate.getDate() === 1
                          ? Colors.textLight
                          : Colors.text
                      }
                    />
                  </TouchableOpacity>
                  <Text style={styles.datePickerValue}>{selectedDate.getDate()}</Text>
                  <TouchableOpacity
                    onPress={() => changeDay(1)}
                    style={styles.datePickerArrow}
                    disabled={selectedDate.getDate() >= getDaysInMonth(selectedDate)}
                  >
                    <Ionicons
                      name="chevron-down"
                      size={24}
                      color={
                        selectedDate.getDate() >= getDaysInMonth(selectedDate)
                          ? Colors.textLight
                          : Colors.text
                      }
                    />
                  </TouchableOpacity>
                </View>
              </View>
            </View>
          </View>
        </TouchableOpacity>
      </Modal>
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
  datePickerContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingVertical: Spacing.xl,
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
  datePickerControls: {
    alignItems: 'center',
  },
  datePickerArrow: {
    padding: Spacing.xs,
    minHeight: 40,
    justifyContent: 'center',
    alignItems: 'center',
  },
  datePickerValue: {
    fontFamily: Typography.fontFamily.bold,
    fontSize: Typography.fontSize.xl,
    color: Colors.text,
    marginVertical: Spacing.sm,
    minWidth: 60,
    textAlign: 'center',
  },
});
