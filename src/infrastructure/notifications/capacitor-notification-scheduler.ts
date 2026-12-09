import type {
  NotificationPermission,
  NotificationScheduler,
  ScheduleNotificationInput,
} from '../../domain/notifications/notification-scheduler.js';
import {
  cancelLocalNotification,
  listPendingLocalNotificationIds,
  readCapacitorPlatform,
  requestLocalNotificationPermission,
  scheduleLocalNotification,
} from '../../platform/notifications/capacitor-local-notifications.js';

export function createCapacitorNotificationScheduler(): NotificationScheduler {
  return {
    platform: () => readCapacitorPlatform(),
    requestPermission: async (): Promise<NotificationPermission> =>
      requestLocalNotificationPermission(),
    schedule: async (input: ScheduleNotificationInput): Promise<void> =>
      scheduleLocalNotification(input),
    pendingIds: async (): Promise<number[]> => listPendingLocalNotificationIds(),
    cancel: async (id: number): Promise<void> => cancelLocalNotification(id),
  };
}