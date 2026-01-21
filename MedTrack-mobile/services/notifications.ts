import * as Notifications from 'expo-notifications';
import * as Device from 'expo-device';

// Configure notification handler
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
  }),
});

class NotificationService {
  async requestPermissions(): Promise<boolean> {
    if (!Device.isDevice) {
      return false;
    }

    const { status: existingStatus } = await Notifications.getPermissionsAsync();
    let finalStatus = existingStatus;

    if (existingStatus !== 'granted') {
      const { status } = await Notifications.requestPermissionsAsync();
      finalStatus = status;
    }

    if (finalStatus !== 'granted') {
      return false;
    }

    return true;
  }

  async scheduleNotification(
    identifier: string,
    title: string,
    body: string,
    date: Date,
    data?: Record<string, any>
  ): Promise<string> {
    const notificationId = await Notifications.scheduleNotificationAsync({
      content: {
        title,
        body,
        sound: true,
        priority: Notifications.AndroidNotificationPriority.HIGH,
        data: data || {},
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date: date,
      },
      identifier,
    });

    return notificationId;
  }

  async cancelNotification(identifier: string): Promise<void> {
    await Notifications.cancelScheduledNotificationAsync(identifier);
  }

  async cancelAllNotifications(): Promise<void> {
    await Notifications.cancelAllScheduledNotificationsAsync();
  }

  async getAllScheduledNotifications(): Promise<Notifications.NotificationRequest[]> {
    return await Notifications.getAllScheduledNotificationsAsync();
  }

  // Schedule notifications for a medicine
  async scheduleMedicineNotifications(
    medicineId: string,
    medicineName: string,
    dosage: string,
    times: string[],
    startDate: Date,
    endDate: Date
  ): Promise<string[]> {
    const notificationIds: string[] = [];
    const now = new Date();

    // Generate dates between start and end
    const dates: Date[] = [];
    const currentDate = new Date(startDate);
    currentDate.setHours(0, 0, 0, 0); // Ensure start of day
    
    const endDateCopy = new Date(endDate);
    endDateCopy.setHours(23, 59, 59, 999); // Ensure end of day

    while (currentDate <= endDateCopy) {
      for (const time of times) {
        const [hours, minutes] = time.split(':').map(Number);
        const notificationDate = new Date(currentDate);
        notificationDate.setHours(hours, minutes, 0, 0);

        // Schedule notifications for times within the next 24 hours
        // Allow scheduling even if the time is very close to now (within 1 minute)
        // This handles cases where medicine is added very close to the scheduled time
        const oneMinuteFromNow = now.getTime() - 60000; // Allow 1 minute in the past
        const oneDayFromNow = now.getTime() + 24 * 60 * 60 * 1000; // 24 hours in the future
        
        if (notificationDate.getTime() >= oneMinuteFromNow && notificationDate.getTime() <= oneDayFromNow) {
          dates.push(notificationDate);
        }
      }
      // Move to next day
      currentDate.setDate(currentDate.getDate() + 1);
    }

    // Schedule all notifications
    for (const date of dates) {
      const identifier = `${medicineId}_${date.getTime()}`;
      try {
        const notificationId = await this.scheduleNotification(
          identifier,
          'Medication Reminder',
          `Time to take ${medicineName} (${dosage})`,
          date,
          { medicineId }
        );
        notificationIds.push(notificationId);
      } catch (error) {
        // Log error but continue scheduling other notifications
        console.error(`Failed to schedule notification for ${date.toISOString()}:`, error);
      }
    }

    return notificationIds;
  }

  // Cancel all notifications for a medicine
  async cancelMedicineNotifications(medicineId: string): Promise<void> {
    const allNotifications = await this.getAllScheduledNotifications();
    const medicineNotifications = allNotifications.filter((notification) =>
      notification.identifier.startsWith(`${medicineId}_`)
    );

    for (const notification of medicineNotifications) {
      await this.cancelNotification(notification.identifier);
    }
  }
}

export default new NotificationService();
