import type { IntakeOccurrenceKey } from '../intakes/intake.js';
import type { CyclePattern, ScheduleKind } from '../schedules/schedule-kind.js';
import type { ScheduleFrequency, ScheduleWeekday } from '../schedules/schedule.js';

export type NotificationPlatform = 'android' | 'web' | 'ios';

export type NotificationPermission = 'granted' | 'denied';

export type ScheduleNotificationInput = {
  id: number;
  title: string;
  body: string;
  at: Date;
};

export type NotificationScheduler = {
  platform(): NotificationPlatform;
  requestPermission(): Promise<NotificationPermission>;
  schedule(input: ScheduleNotificationInput): Promise<void>;
  pendingIds(): Promise<number[]>;
  cancel(id: number): Promise<void>;
};
export type ScheduleReminderSlot = Readonly<{
  scheduleId: string;
  time: string;
}>;

export type OpenedScheduleReminder = Readonly<{ token?: string }>;

export type ScheduleReminder = ScheduleReminderSlot & Readonly<{
  scheduleKind: ScheduleKind;
  cyclePattern: CyclePattern | null;
  frequency: ScheduleFrequency;
  weekdays: readonly ScheduleWeekday[];
  startDate: string;
  endDate: string | null;
}>;

export type PostponedScheduleReminder = IntakeOccurrenceKey & Readonly<{
  postponedUntil: string;
}>;

export type ScheduleReminderPermission = NotificationPermission | 'prompt' | 'prompt-with-rationale';

export type ScheduleReminderScheduler = NotificationScheduler & {
  checkPermission(): Promise<ScheduleReminderPermission>;
  checkExactPermission(): Promise<NotificationPermission>;
  listScheduleReminders(): Promise<ScheduleReminder[]>;
  scheduleReminder(reminder: ScheduleReminder): Promise<void>;
  cancelScheduleReminder(slot: ScheduleReminderSlot): Promise<void>;
  listPostponedReminders(): Promise<readonly PostponedScheduleReminder[]>;
  schedulePostponedReminder(reminder: PostponedScheduleReminder): Promise<void>;
  cancelPostponedReminder(key: IntakeOccurrenceKey): Promise<void>;
  listenForReminderOpen(listener: (reminder: OpenedScheduleReminder) => void): Promise<() => Promise<void>>;
  dismissPautaNotifications(): Promise<void>;
  scheduleLimitReached(): boolean;
};
