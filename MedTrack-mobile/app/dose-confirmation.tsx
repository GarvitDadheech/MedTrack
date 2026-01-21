import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { Colors, Typography, Spacing } from '@/constants/theme';
import Card from '@/components/ui/Card';
import Button from '@/components/ui/Button';
import ApiService from '@/services/api';
import Toast from 'react-native-toast-message';
import * as Haptics from 'expo-haptics';

export default function DoseConfirmationScreen() {
  const router = useRouter();
  const { medicineId } = useLocalSearchParams<{ medicineId: string }>();
  const [medicine, setMedicine] = useState<any>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (medicineId) {
      loadMedicine();
    }
  }, [medicineId]);

  const loadMedicine = async () => {
    try {
      const response = await ApiService.getMedicine(medicineId);
      if (response.success) {
        setMedicine(response.data);
      }
    } catch (error) {
      // Error loading medicine
    }
  };

  const handleConfirm = async () => {
    try {
      setLoading(true);
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

      const response = await ApiService.logDose(medicineId);
      if (response.success) {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        Toast.show({
          type: 'success',
          text1: 'Success',
          text2: 'Dose logged successfully!',
          position: 'top',
        });
        setTimeout(() => {
          router.replace('/(tabs)');
        }, 1500);
      }
    } catch (error) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      Toast.show({
        type: 'error',
        text1: 'Error',
        text2: error instanceof Error ? error.message : 'Failed to log dose',
        position: 'top',
      });
      setTimeout(() => {
        router.replace('/(tabs)');
      }, 2000);
    } finally {
      setLoading(false);
    }
  };

  const handleSkip = () => {
    router.replace('/(tabs)');
  };

  if (!medicine) {
    return (
      <SafeAreaView style={styles.container}>
        <Text>Loading...</Text>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      <View style={styles.content}>
        <View style={styles.iconContainer}>
          <Text style={styles.iconText}>💊</Text>
        </View>

        <Text style={styles.title}>Medication Reminder</Text>
        <Text style={styles.subtitle}>
          Time to take your medication
        </Text>

        <Card style={styles.medicineCard}>
          <Text style={styles.medicineName}>{medicine.name}</Text>
          <Text style={styles.medicineDosage}>{medicine.dosage}</Text>
        </Card>

        <View style={styles.buttonContainer}>
          <Button
            title="Mark as Taken"
            onPress={handleConfirm}
            loading={loading}
            size="large"
            style={styles.confirmButton}
          />
          <TouchableOpacity onPress={handleSkip} style={styles.skipButton}>
            <Text style={styles.skipText}>Skip</Text>
          </TouchableOpacity>
        </View>
      </View>
      <Toast />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  content: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.xl,
  },
  iconContainer: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: Colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.xl,
  },
  iconText: {
    fontSize: 60,
  },
  title: {
    fontFamily: Typography.fontFamily.bold,
    fontSize: Typography.fontSize.xxxl,
    color: Colors.text,
    marginBottom: Spacing.sm,
    textAlign: 'center',
  },
  subtitle: {
    fontFamily: Typography.fontFamily.regular,
    fontSize: Typography.fontSize.md,
    color: Colors.textSecondary,
    textAlign: 'center',
    marginBottom: Spacing.xl,
  },
  medicineCard: {
    width: '100%',
    alignItems: 'center',
    padding: Spacing.lg,
    marginBottom: Spacing.xl,
  },
  medicineName: {
    fontFamily: Typography.fontFamily.bold,
    fontSize: Typography.fontSize.xl,
    color: Colors.text,
    marginBottom: Spacing.xs,
  },
  medicineDosage: {
    fontFamily: Typography.fontFamily.regular,
    fontSize: Typography.fontSize.md,
    color: Colors.textSecondary,
  },
  buttonContainer: {
    width: '100%',
  },
  confirmButton: {
    marginBottom: Spacing.md,
  },
  skipButton: {
    alignItems: 'center',
    padding: Spacing.md,
  },
  skipText: {
    fontFamily: Typography.fontFamily.medium,
    fontSize: Typography.fontSize.md,
    color: Colors.textSecondary,
  },
});
