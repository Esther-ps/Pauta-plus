import type {
  NotificationPermission,
  NotificationPlatform,
  NotificationScheduler,
  ScheduleNotificationInput,
} from '../../domain/notifications/notification-scheduler.js';
import type { CapacitorHostPlatform } from '../../platform/notifications/capacitor-host-platform.js';
import {
  cancelLocalNotification,
  listPendingLocalNotificationIds,
  readCapacitorPlatform,
  requestLocalNotificationPermission,
  scheduleLocalNotification,
} from '../../platform/notifications/capacitor-local-notifications.js';

function toNotificationPlatform(host: CapacitorHostPlatform): NotificationPlatform {
  return host;
}

export function createCapacitorNotificationScheduler(): NotificationScheduler {
  return {
    platform: () => toNotificationPlatform(readCapacitorPlatform()),
    requestPermission: async (): Promise<NotificationPermission> =>
      requestLocalNotificationPermission(),
    schedule: async (input: ScheduleNotificationInput): Promise<void> =>
      scheduleLocalNotification(input),
    pendingIds: async (): Promise<number[]> => listPendingLocalNotificationIds(),
    cancel: async (id: number): Promise<void> => cancelLocalNotification(id),
  };
}