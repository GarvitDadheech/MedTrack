import React, { useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  RefreshControl,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter, useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import * as Notifications from 'expo-notifications';
import Toast from 'react-native-toast-message';
import { Colors, Typography, Spacing, Shadows } from '@/constants/theme';
import Card from '@/components/ui/Card';
import Button from '@/components/ui/Button';
import AuthService from '@/services/auth';
import NotificationService from '@/services/notifications';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import { fetchMedicines, clearMedicines, Medicine } from '@/store/slices/medicineSlice';
import * as Haptics from 'expo-haptics';

export default function MedicinesScreen() {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const { medicines, loading } = useAppSelector((state) => state.medicines);
  const [refreshing, setRefreshing] = React.useState(false);

  // Load medicines when screen is focused
  useFocusEffect(
    React.useCallback(() => {
      dispatch(fetchMedicines());
    }, [dispatch])
  );

  // Also load on mount
  useEffect(() => {
    dispatch(fetchMedicines());
  }, [dispatch]);

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      const result = await dispatch(fetchMedicines());
      if (fetchMedicines.fulfilled.match(result)) {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        Toast.show({
          type: 'success',
          text1: 'Refreshed',
          text2: 'Medicines list updated',
          position: 'top',
        });
      } else {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
        Toast.show({
          type: 'error',
          text1: 'Error',
          text2: result.payload as string || 'Failed to refresh medicines',
          position: 'top',
        });
      }
    } catch (error) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      Toast.show({
        type: 'error',
        text1: 'Error',
        text2: error instanceof Error ? error.message : 'Failed to refresh medicines',
        position: 'top',
      });
    } finally {
      setRefreshing(false);
    }
  };

  const handleAddMedicine = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    router.push('../add-medicine');
  };

  const handleMedicinePress = (medicine: Medicine) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    router.push({
      pathname: '/medicine-details',
      params: { id: medicine.id },
    });
  };

  const handleSignOut = async () => {
    Alert.alert(
      'Sign Out',
      'Are you sure you want to sign out?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Sign Out',
          style: 'destructive',
          onPress: async () => {
            await AuthService.signOut();
            dispatch(clearMedicines());
            router.replace('/(auth)/login');
          },
        },
      ]
    );
  };

  const testNotification = async () => {
    try {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      
      // Request permissions first
      const hasPermission = await NotificationService.requestPermissions();
      if (!hasPermission) {
        Toast.show({
          type: 'error',
          text1: 'Permission Required',
          text2: 'Please enable notifications in your device settings',
          position: 'top',
        });
        return;
      }

      // Show options for testing
      Alert.alert(
        'Test Notification',
        'Choose a test option:',
        [
          {
            text: 'Immediate',
            onPress: async () => {
              await Notifications.scheduleNotificationAsync({
                content: {
                  title: 'Medication Reminder',
                  body: 'Time to take Paracetamol (500mg)',
                  sound: true,
                  priority: Notifications.AndroidNotificationPriority.HIGH,
                  data: { medicineId: 'test-123' },
                },
                trigger: null, // Immediate
              });
              Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
              Toast.show({
                type: 'success',
                text1: 'Success',
                text2: 'Notification sent! Check your notification tray.',
                position: 'top',
              });
            },
          },
          {
            text: 'In 5 seconds',
            onPress: async () => {
              const date = new Date();
              date.setSeconds(date.getSeconds() + 5);
              await Notifications.scheduleNotificationAsync({
                content: {
                  title: 'Medication Reminder',
                  body: 'Time to take Paracetamol (500mg)',
                  sound: true,
                  priority: Notifications.AndroidNotificationPriority.HIGH,
                  data: { medicineId: 'test-123' },
                },
                trigger: {
                  type: Notifications.SchedulableTriggerInputTypes.DATE,
                  date: date,
                },
              });
              Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
              Toast.show({
                type: 'success',
                text1: 'Scheduled',
                text2: 'Notification will appear in 5 seconds!',
                position: 'top',
              });
            },
          },
          {
            text: 'View Scheduled',
            onPress: async () => {
              const scheduled = await NotificationService.getAllScheduledNotifications();
              Toast.show({
                type: 'info',
                text1: 'Scheduled Notifications',
                text2: `You have ${scheduled.length} notification(s) scheduled.`,
                position: 'top',
              });
            },
          },
          { text: 'Cancel', style: 'cancel' },
        ]
      );
    } catch {
      Toast.show({
        type: 'error',
        text1: 'Error',
        text2: 'Failed to test notification',
        position: 'top',
      });
    }
  };

  const formatFrequency = (frequency: string, customTimes?: string[] | null) => {
    switch (frequency) {
      case 'once_daily':
        return 'Once Daily';
      case 'twice_daily':
        return 'Twice Daily';
      case 'custom':
        return `Custom (${customTimes?.length || 0} times)`;
      default:
        return frequency;
    }
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  };

  const renderMedicine = ({ item }: { item: Medicine }) => (
    <TouchableOpacity
      onPress={() => handleMedicinePress(item)}
      activeOpacity={0.7}
    >
      <Card style={styles.medicineCard} variant="elevated">
        <View style={styles.medicineHeader}>
          <View style={styles.medicineIcon}>
            <Text style={styles.medicineIconText}>💊</Text>
          </View>
          <View style={styles.medicineInfo}>
            <Text style={styles.medicineName}>{item.name}</Text>
            <Text style={styles.medicineDosage}>{item.dosage}</Text>
          </View>
        </View>
        <View style={styles.medicineDetails}>
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Frequency:</Text>
            <Text style={styles.detailValue}>
              {formatFrequency(item.frequency, item.custom_times)}
            </Text>
          </View>
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Duration:</Text>
            <Text style={styles.detailValue}>
              {item.duration_days} days ({formatDate(item.start_date)} - {formatDate(item.end_date)})
            </Text>
          </View>
        </View>
      </Card>
    </TouchableOpacity>
  );

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.title}>My Medicines</Text>
        <View style={styles.headerActions}>
          <TouchableOpacity onPress={testNotification} style={styles.testButton}>
            <Ionicons name="notifications-outline" size={20} color={Colors.primary} />
          </TouchableOpacity>
          <TouchableOpacity onPress={handleSignOut}>
            <Text style={styles.signOutText}>Sign Out</Text>
          </TouchableOpacity>
        </View>
      </View>

      {medicines.length === 0 && !loading ? (
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyIcon}>💊</Text>
          <Text style={styles.emptyTitle}>No Medicines Yet</Text>
          <Text style={styles.emptyText}>
            Add your first medicine to start tracking your medication schedule
          </Text>
          <Button
            title="Add Medicine"
            onPress={handleAddMedicine}
            style={styles.addButton}
          />
        </View>
      ) : (
        <>
          <FlatList
            data={medicines}
            renderItem={renderMedicine}
            keyExtractor={(item) => item.id}
            contentContainerStyle={styles.listContent}
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                onRefresh={handleRefresh}
                tintColor={Colors.primary}
              />
            }
          />
          <View style={styles.fabContainer}>
            <TouchableOpacity
              style={styles.fab}
              onPress={handleAddMedicine}
              activeOpacity={0.8}
            >
              <Text style={styles.fabText}>+</Text>
            </TouchableOpacity>
          </View>
        </>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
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
  title: {
    fontFamily: Typography.fontFamily.bold,
    fontSize: Typography.fontSize.xxl,
    color: Colors.text,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  testButton: {
    padding: Spacing.xs,
  },
  signOutText: {
    fontFamily: Typography.fontFamily.medium,
    fontSize: Typography.fontSize.sm,
    color: Colors.error,
  },
  listContent: {
    padding: Spacing.md,
  },
  medicineCard: {
    marginBottom: Spacing.md,
  },
  medicineHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: Spacing.sm,
  },
  medicineIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: Colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: Spacing.md,
  },
  medicineIconText: {
    fontSize: 24,
  },
  medicineInfo: {
    flex: 1,
  },
  medicineName: {
    fontFamily: Typography.fontFamily.semiBold,
    fontSize: Typography.fontSize.lg,
    color: Colors.text,
    marginBottom: 2,
  },
  medicineDosage: {
    fontFamily: Typography.fontFamily.regular,
    fontSize: Typography.fontSize.sm,
    color: Colors.textSecondary,
  },
  medicineDetails: {
    marginTop: Spacing.sm,
    paddingTop: Spacing.sm,
    borderTopWidth: 1,
    borderTopColor: Colors.divider,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: Spacing.xs,
  },
  detailLabel: {
    fontFamily: Typography.fontFamily.medium,
    fontSize: Typography.fontSize.sm,
    color: Colors.textSecondary,
  },
  detailValue: {
    fontFamily: Typography.fontFamily.regular,
    fontSize: Typography.fontSize.sm,
    color: Colors.text,
    flex: 1,
    textAlign: 'right',
  },
  emptyContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.xl,
  },
  emptyIcon: {
    fontSize: 80,
    marginBottom: Spacing.lg,
  },
  emptyTitle: {
    fontFamily: Typography.fontFamily.bold,
    fontSize: Typography.fontSize.xl,
    color: Colors.text,
    marginBottom: Spacing.sm,
  },
  emptyText: {
    fontFamily: Typography.fontFamily.regular,
    fontSize: Typography.fontSize.md,
    color: Colors.textSecondary,
    textAlign: 'center',
    marginBottom: Spacing.xl,
    lineHeight: Typography.lineHeight.md,
  },
  addButton: {
    width: '100%',
    maxWidth: 300,
  },
  fabContainer: {
    position: 'absolute',
    bottom: 24,
    right: 24,
  },
  fab: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    ...Shadows.lg,
  },
  fabText: {
    fontSize: 32,
    color: Colors.white,
    fontFamily: Typography.fontFamily.regular,
    lineHeight: 36,
  },
});
