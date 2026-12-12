import { Capacitor, registerPlugin } from '@capacitor/core';
import { LocalNotifications } from '@capacitor/local-notifications';
import type { IntakeOccurrenceKey } from '../../domain/intakes/intake.js';
import type { PostponedScheduleReminder } from '../../domain/notifications/notification-scheduler.js';
import type { CapacitorHostPlatform } from './capacitor-host-platform.js';

type AndroidReminderSlot = { scheduleId: string; time: string };
type AndroidReminder = AndroidReminderSlot & {
  startDate: string;
  endDate: string | null;
  frequency: 'once' | 'daily' | 'weekly';
  weekdays: readonly (1 | 2 | 3 | 4 | 5 | 6 | 7)[];
};

const androidReminders = registerPlugin<{
  isDisplayEnabled(): Promise<{ enabled: boolean }>;
  listReminders(): Promise<{ reminders: AndroidReminder[] }>;
  scheduleReminder(reminder: AndroidReminder): Promise<void>;
  cancelReminder(slot: AndroidReminderSlot): Promise<void>;
  listPostponedReminders(): Promise<{ reminders: PostponedScheduleReminder[] }>;
  schedulePostponedReminder(reminder: PostponedScheduleReminder): Promise<void>;
  cancelPostponedReminder(key: IntakeOccurrenceKey): Promise<void>;
}>('ScheduleReminders');

const POSTPONE_ACTION_PREFIX = 'postpone_';

export function isReminderPostponeNotificationAction(actionId: string | undefined): boolean {
  return actionId !== undefined && actionId.startsWith(POSTPONE_ACTION_PREFIX);
}

export function readCapacitorPlatform(): CapacitorHostPlatform {
  const platform = Capacitor.getPlatform();
  if (platform === 'android' || platform === 'ios' || platform === 'web') {
    return platform;
  }
  return 'web';
}

export async function requestLocalNotificationPermission(): Promise<'granted' | 'denied'> {
  const current = await LocalNotifications.checkPermissions();
  if (current.display === 'granted') {
    return 'granted';
  }

  const requested = await LocalNotifications.requestPermissions();
  return requested.display === 'granted' ? 'granted' : 'denied';
}

export async function scheduleLocalNotification(input: {
  id: number;
  title: string;
  body: string;
  at: Date;
}): Promise<void> {
  await LocalNotifications.schedule({
    notifications: [
      {
        id: input.id,
        title: input.title,
        body: input.body,
        schedule: { at: input.at },
      },
    ],
  });
}

export async function listPendingLocalNotificationIds(): Promise<number[]> {
  const pending = await LocalNotifications.getPending();
  return pending.notifications.map((notification) => notification.id);
}

export async function cancelLocalNotification(id: number): Promise<void> {
  await LocalNotifications.cancel({ notifications: [{ id }] });
}

export async function checkLocalNotificationPermission() {
  if (readCapacitorPlatform() !== 'android') {
    return 'denied';
  }
  const { display } = await LocalNotifications.checkPermissions();
  if (display !== 'granted') {
    return display;
  }
  const { enabled } = await androidReminders.isDisplayEnabled();
  return enabled ? 'granted' : 'denied';
}

export async function checkExactLocalNotificationPermission() {
  if (readCapacitorPlatform() !== 'android') {
    return 'denied';
  }
  const { exact_alarm } = await LocalNotifications.checkExactNotificationSetting();
  return exact_alarm === 'granted' ? 'granted' : 'denied';
}

export async function listAndroidScheduleReminders(): Promise<AndroidReminder[]> {
  if (readCapacitorPlatform() !== 'android') {
    return [];
  }
  const { reminders } = await androidReminders.listReminders();
  return reminders;
}

export async function scheduleAndroidReminder(reminder: AndroidReminder): Promise<void> {
  await androidReminders.scheduleReminder(reminder);
}

export async function cancelAndroidReminder(slot: AndroidReminderSlot): Promise<void> {
  if (readCapacitorPlatform() === 'android') {
    await androidReminders.cancelReminder(slot);
  }
}

export async function listPostponedAndroidReminders(): Promise<readonly PostponedScheduleReminder[]> {
  if (readCapacitorPlatform() !== 'android') {
    return [];
  }
  const { reminders } = await androidReminders.listPostponedReminders();
  return reminders;
}

export async function schedulePostponedAndroidReminder(reminder: PostponedScheduleReminder): Promise<void> {
  if (readCapacitorPlatform() === 'android') {
    await androidReminders.schedulePostponedReminder(reminder);
  }
}

export async function cancelPostponedAndroidReminder(key: IntakeOccurrenceKey): Promise<void> {
  if (readCapacitorPlatform() === 'android') {
    await androidReminders.cancelPostponedReminder(key);
  }
}

export type OpenedScheduleReminder = { token?: string };

export async function listenForAndroidReminderOpen(listener: (reminder: OpenedScheduleReminder) => void) {
  if (readCapacitorPlatform() !== 'android') {
    return async () => {};
  }
  const handle = await LocalNotifications.addListener('localNotificationActionPerformed', (action) => {
    const extra: unknown = action.notification?.extra;
    if (action.actionId === 'tap' && typeof extra === 'object' && extra !== null) {
      const token = 'scheduleReminderToken' in extra && typeof extra.scheduleReminderToken === 'string'
        ? extra.scheduleReminderToken : undefined;
      listener({ token });
    }
  });
  return () => handle.remove();
}

export async function listenForAndroidReminderPostpone(listener: () => void) {
  if (readCapacitorPlatform() !== 'android') {
    return async () => {};
  }
  const handle = await LocalNotifications.addListener('localNotificationActionPerformed', (action) => {
    if (isReminderPostponeNotificationAction(action.actionId)) {
      listener();
    }
  });
  return () => handle.remove();
}
