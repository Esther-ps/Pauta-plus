import type {
  NotificationPermission,
  NotificationPlatform,
  ScheduleReminderScheduler,
  ScheduleNotificationInput,
} from '../../domain/notifications/notification-scheduler.js';
import type { CapacitorHostPlatform } from '../../platform/notifications/capacitor-host-platform.js';
import {
  cancelLocalNotification,
  cancelAndroidReminder,
  checkExactLocalNotificationPermission,
  checkLocalNotificationPermission,
  listAndroidScheduleReminders,
  listPendingLocalNotificationIds,
  listenForAndroidReminderOpen,
  listPostponedAndroidReminders,
  readCapacitorPlatform,
  requestLocalNotificationPermission,
  cancelPostponedAndroidReminder,
  scheduleAndroidReminder,
  schedulePostponedAndroidReminder,
  scheduleLocalNotification,
} from '../../platform/notifications/capacitor-local-notifications.js';

function toNotificationPlatform(host: CapacitorHostPlatform): NotificationPlatform {
  return host;
}

export function createCapacitorNotificationScheduler(): ScheduleReminderScheduler {
  return {
    platform: () => toNotificationPlatform(readCapacitorPlatform()),
    requestPermission: async (): Promise<NotificationPermission> =>
      requestLocalNotificationPermission(),
    schedule: async (input: ScheduleNotificationInput): Promise<void> =>
      scheduleLocalNotification(input),
    pendingIds: async (): Promise<number[]> => listPendingLocalNotificationIds(),
    cancel: async (id: number): Promise<void> => cancelLocalNotification(id),
    checkPermission: checkLocalNotificationPermission,
    checkExactPermission: checkExactLocalNotificationPermission,
    listScheduleReminders: listAndroidScheduleReminders,
    scheduleReminder: scheduleAndroidReminder,
    cancelScheduleReminder: cancelAndroidReminder,
    listPostponedReminders: listPostponedAndroidReminders,
    schedulePostponedReminder: schedulePostponedAndroidReminder,
    cancelPostponedReminder: cancelPostponedAndroidReminder,
    listenForReminderOpen: listenForAndroidReminderOpen,
  };
}
