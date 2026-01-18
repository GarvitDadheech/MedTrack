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
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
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

  const getTodayDate = () => {
    const today = new Date();
    return today.toISOString().split('T')[0];
  };

  return (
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

            <Input
              label="Start Date"
              placeholder="YYYY-MM-DD"
              value={formData.start_date}
              onChangeText={(text) => setFormData({ ...formData, start_date: text })}
              error={errors.start_date}
            />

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
});
