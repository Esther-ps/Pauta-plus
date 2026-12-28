import { civilDateAt, plannedIntakeInstant } from '../../domain/intakes/intake.js';
import type { IntakeOccurrenceKey } from '../../domain/intakes/intake.js';
import { findNextReminder } from '../../domain/notifications/find-next-reminder.js';
import type {
  NotificationPermission,
  NotificationPlatform,
  PostponedScheduleReminder,
  ScheduleNotificationInput,
  ScheduleReminder,
  ScheduleReminderScheduler,
  ScheduleReminderSlot,
} from '../../domain/notifications/notification-scheduler.js';
import { isScheduleKind, parseCyclePattern } from '../../domain/schedules/schedule-kind.js';
import type { ScheduleFrequency, ScheduleWeekday } from '../../domain/schedules/schedule.js';
import type { CapacitorHostPlatform } from '../../platform/notifications/capacitor-host-platform.js';
import {
  cancelAndroidReminder,
  cancelLocalNotifications,
  cancelPostponedAndroidReminder,
  checkExactLocalNotificationPermission,
  checkLocalNotificationPermission,
  listAndroidScheduleReminders,
  listPendingLocalNotificationIds,
  listPendingLocalNotifications,
  listPostponedAndroidReminders,
  listenForAndroidReminderOpen,
  readCapacitorPlatform,
  requestLocalNotificationPermission,
  scheduleAndroidReminder,
  scheduleLocalNotification,
  schedulePostponedAndroidReminder,
} from '../../platform/notifications/capacitor-local-notifications.js';
import type { ReminderOpeningOccurrence, ReminderOpeningStore } from './sqlite-reminder-opening-store.js';

export const SCHEDULE_REMINDER_TITLE = 'Recordatorio de pauta+';
export const SCHEDULE_REMINDER_BODY = 'Abre la aplicación para consultar el detalle.';

const TOKEN_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

type IosReminderKind = 'schedule' | 'postponed';

type ParsedIosReminder = {
  kind: IosReminderKind;
  reminder: ScheduleReminder;
  plannedDate: string;
  plannedTime: string;
  postponedUntil?: string;
};

function toNotificationPlatform(host: CapacitorHostPlatform): NotificationPlatform {
  return host;
}

function slotKey(slot: ScheduleReminderSlot): string {
  return `${slot.scheduleId}\u0000${slot.time}`;
}

function occurrenceKey(key: Pick<IntakeOccurrenceKey, 'scheduleId' | 'plannedDate' | 'plannedTime'>): string {
  return `${key.scheduleId}\u0000${key.plannedDate}\u0000${key.plannedTime}`;
}

export function reminderNotificationId(
  kind: IosReminderKind,
  scheduleId: string,
  plannedDate: string,
  plannedTime: string,
): number {
  const text = `${kind}\u0000${scheduleId}\u0000${plannedDate}\u0000${plannedTime}`;
  let hash = 2166136261;
  for (let index = 0; index < text.length; index += 1) {
    hash ^= text.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  const id = (hash >>> 0) & 0x7fffffff;
  return id === 0 ? 1 : id;
}

function reminderCalendar(reminder: ScheduleReminder) {
  return {
    status: 'active' as const,
    startDate: reminder.startDate,
    endDate: reminder.endDate,
    frequency: reminder.frequency,
    weekdays: reminder.weekdays,
    times: [reminder.time],
    scheduleKind: reminder.scheduleKind,
    cyclePattern: reminder.cyclePattern,
  };
}

function isFrequency(value: unknown): value is ScheduleFrequency {
  return value === 'daily' || value === 'weekly' || value === 'once';
}

function isWeekday(value: unknown): value is ScheduleWeekday {
  return value === 1 || value === 2 || value === 3 || value === 4 || value === 5 || value === 6 || value === 7;
}

function readWeekdays(value: unknown): readonly ScheduleWeekday[] | null {
  if (!Array.isArray(value) || value.length > 7) return null;
  const days: ScheduleWeekday[] = [];
  for (const day of value) {
    if (!isWeekday(day) || days.includes(day)) return null;
    days.push(day);
  }
  return days;
}

function readCivilDate(value: unknown): string | null {
  return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) ? value : null;
}

function readCivilTime(value: unknown): string | null {
  return typeof value === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(value) ? value : null;
}

export function readIosReminderExtra(extra: unknown): ParsedIosReminder | null {
  if (typeof extra !== 'object' || extra === null) return null;
  const record = extra as Record<string, unknown>;
  if (record.kind !== 'schedule' && record.kind !== 'postponed') return null;
  if (typeof record.scheduleReminderToken !== 'string' || !TOKEN_PATTERN.test(record.scheduleReminderToken)) return null;
  const scheduleId = typeof record.scheduleId === 'string' && record.scheduleId.length > 0 ? record.scheduleId : null;
  const time = readCivilTime(record.time);
  const plannedDate = readCivilDate(record.plannedDate);
  const plannedTime = readCivilTime(record.plannedTime);
  const startDate = readCivilDate(record.startDate);
  const endDate = record.endDate === null ? null : readCivilDate(record.endDate);
  const weekdays = readWeekdays(record.weekdays);
  const endDateInvalid = record.endDate !== null && endDate === null;
  if (
    scheduleId === null || time === null || plannedDate === null || plannedTime === null ||
    startDate === null || endDateInvalid || weekdays === null ||
    !isFrequency(record.frequency) || typeof record.scheduleKind !== 'string' || !isScheduleKind(record.scheduleKind)
  ) {
    return null;
  }
  const scheduleKind = record.scheduleKind;
  const cyclePattern = parseCyclePattern(record.cyclePattern);
  if (record.cyclePattern !== null && record.cyclePattern !== undefined && cyclePattern === null) return null;
  const postponedUntil = typeof record.postponedUntil === 'string' ? record.postponedUntil : undefined;
  if (record.kind === 'postponed' && postponedUntil === undefined) return null;
  return {
    kind: record.kind,
    plannedDate,
    plannedTime,
    postponedUntil,
    reminder: {
      scheduleId,
      time,
      scheduleKind,
      cyclePattern,
      frequency: record.frequency,
      weekdays,
      startDate,
      endDate,
    },
  };
}

function reminderExtra(
  reminder: ScheduleReminder,
  occurrence: { kind: IosReminderKind; plannedDate: string; plannedTime: string; token: string; postponedUntil?: string },
): Record<string, unknown> {
  return {
    scheduleReminderToken: occurrence.token,
    kind: occurrence.kind,
    scheduleId: reminder.scheduleId,
    time: reminder.time,
    plannedDate: occurrence.plannedDate,
    plannedTime: occurrence.plannedTime,
    scheduleKind: reminder.scheduleKind,
    cyclePattern: reminder.cyclePattern,
    frequency: reminder.frequency,
    weekdays: [...reminder.weekdays],
    startDate: reminder.startDate,
    endDate: reminder.endDate,
    postponedUntil: occurrence.postponedUntil ?? null,
  };
}

async function acceptIosNotification(input: {
  id: number;
  at: Date;
  extra: Record<string, unknown>;
}): Promise<'accepted' | 'limit'> {
  try {
    await scheduleLocalNotification({
      id: input.id,
      title: SCHEDULE_REMINDER_TITLE,
      body: SCHEDULE_REMINDER_BODY,
      at: input.at,
      extra: input.extra,
    });
  } catch {
    return 'limit';
  }
  const pending = await listPendingLocalNotificationIds();
  return pending.includes(input.id) ? 'accepted' : 'limit';
}

async function idsForSlot(slot: ScheduleReminderSlot): Promise<number[]> {
  const pending = await listPendingLocalNotifications();
  const ids = new Set<number>();
  for (const item of pending) {
    const parsed = readIosReminderExtra(item.extra);
    if (parsed !== null && parsed.reminder.scheduleId === slot.scheduleId && parsed.reminder.time === slot.time) {
      ids.add(item.id);
    }
  }
  return [...ids];
}

export function createCapacitorNotificationScheduler(options?: {
  clock?: () => Date;
  openings?: ReminderOpeningStore;
}): ScheduleReminderScheduler {
  const clock = options?.clock ?? (() => new Date());
  const openings = options?.openings;
  let iosScheduleLimitReached = false;
  let batch: ScheduleReminder[] = [];
  let flushPromise: Promise<void> | null = null;

  async function expandIosReminders(rules: readonly ScheduleReminder[]): Promise<void> {
    iosScheduleLimitReached = false;
    if (rules.length === 0) return;
    const now = clock();
    const wanted = new Map<string, ScheduleReminder>();
    for (const reminder of rules) wanted.set(slotKey(reminder), reminder);
    const pending = await listPendingLocalNotifications();
    const postponedKeys = new Set<string>();
    const pendingIds = new Set<number>();
    const past: { id: number; occurrence: ReminderOpeningOccurrence }[] = [];
    for (const item of pending) {
      pendingIds.add(item.id);
      const parsed = readIosReminderExtra(item.extra);
      if (parsed === null) continue;
      if (parsed.kind === 'postponed') {
        postponedKeys.add(occurrenceKey({
          scheduleId: parsed.reminder.scheduleId,
          plannedDate: parsed.plannedDate,
          plannedTime: parsed.plannedTime,
        }));
        continue;
      }
      if (!wanted.has(slotKey(parsed.reminder))) continue;
      const at = plannedIntakeInstant(parsed.plannedDate, parsed.plannedTime);
      if (at === null || at <= now) {
        past.push({
          id: item.id,
          occurrence: {
            scheduleId: parsed.reminder.scheduleId,
            plannedDate: parsed.plannedDate,
            plannedTime: parsed.plannedTime,
          },
        });
      }
    }
    if (past.length > 0) {
      const ids = past.map((item) => item.id);
      await cancelLocalNotifications(ids);
      for (const item of past) {
        pendingIds.delete(item.id);
        await openings?.deleteOccurrence(item.occurrence);
      }
    }

    const cursors = [...wanted.values()].map((reminder) => ({ reminder, after: now }));
    while (cursors.length > 0) {
      let bestIndex = -1;
      let bestAt: Date | null = null;
      let bestDate = '';
      for (let index = 0; index < cursors.length; index += 1) {
        const at = findNextReminder(
          reminderCalendar(cursors[index].reminder),
          cursors[index].after,
          cursors[index].reminder.time,
        );
        if (at === null) continue;
        if (bestAt === null || at.getTime() < bestAt.getTime()) {
          bestIndex = index;
          bestAt = at;
          bestDate = civilDateAt(at);
        }
      }
      if (bestIndex < 0 || bestAt === null) break;
      const reminder = cursors[bestIndex].reminder;
      cursors[bestIndex] = { reminder, after: bestAt };
      const plannedTime = reminder.time;
      const key = occurrenceKey({ scheduleId: reminder.scheduleId, plannedDate: bestDate, plannedTime });
      const id = reminderNotificationId('schedule', reminder.scheduleId, bestDate, plannedTime);
      if (postponedKeys.has(key) || pendingIds.has(id)) continue;
      const token = crypto.randomUUID();
      const outcome = await acceptIosNotification({
        id,
        at: bestAt,
        extra: reminderExtra(reminder, { kind: 'schedule', plannedDate: bestDate, plannedTime, token }),
      });
      if (outcome === 'limit') {
        iosScheduleLimitReached = true;
        throw new Error('schedule-limit');
      }
      try {
        await openings?.save(token, { scheduleId: reminder.scheduleId, plannedDate: bestDate, plannedTime });
      } catch {
        await cancelLocalNotifications([id]);
        throw new Error('schedule-failed');
      }
      pendingIds.add(id);
    }
  }

  function queueIosReminder(reminder: ScheduleReminder): Promise<void> {
    batch.push(reminder);
    if (flushPromise === null) {
      flushPromise = Promise.resolve().then(async () => {
        const rules = batch.splice(0, batch.length);
        flushPromise = null;
        await expandIosReminders(rules);
      });
    }
    return flushPromise;
  }

  async function scheduleIosPostponed(reminder: PostponedScheduleReminder): Promise<void> {
    const at = new Date(reminder.postponedUntil);
    if (Number.isNaN(at.getTime())) throw new Error('schedule-failed');
    const scheduleNotificationId = reminderNotificationId(
      'schedule', reminder.scheduleId, reminder.plannedDate, reminder.plannedTime,
    );
    const id = reminderNotificationId('postponed', reminder.scheduleId, reminder.plannedDate, reminder.plannedTime);
    const pending = await listPendingLocalNotifications();
    const existingSchedule = pending.find((item) => item.id === scheduleNotificationId);
    const existingPostponed = pending.find((item) => item.id === id);
    const parsedSchedule = existingSchedule === undefined ? null : readIosReminderExtra(existingSchedule.extra);
    const parsedPostponed = existingPostponed === undefined ? null : readIosReminderExtra(existingPostponed.extra);
    await cancelLocalNotifications([scheduleNotificationId]);
    const token = crypto.randomUUID();
    const rule = parsedSchedule?.reminder ?? parsedPostponed?.reminder ?? {
      scheduleId: reminder.scheduleId,
      time: reminder.plannedTime,
      scheduleKind: 'temporary' as const,
      cyclePattern: null,
      frequency: 'daily' as const,
      weekdays: [],
      startDate: reminder.plannedDate,
      endDate: null,
    };
    const outcome = await acceptIosNotification({
      id,
      at,
      extra: reminderExtra(rule, {
        kind: 'postponed',
        plannedDate: reminder.plannedDate,
        plannedTime: reminder.plannedTime,
        token,
        postponedUntil: reminder.postponedUntil,
      }),
    });
    if (outcome === 'limit') {
      iosScheduleLimitReached = true;
      throw new Error('schedule-limit');
    }
    await openings?.save(token, reminder);
  }

  return {
    platform: () => toNotificationPlatform(readCapacitorPlatform()),
    requestPermission: async (): Promise<NotificationPermission> => requestLocalNotificationPermission(),
    schedule: async (input: ScheduleNotificationInput): Promise<void> => scheduleLocalNotification(input),
    pendingIds: async (): Promise<number[]> => listPendingLocalNotificationIds(),
    cancel: async (id: number): Promise<void> => cancelLocalNotifications([id]),
    checkPermission: checkLocalNotificationPermission,
    checkExactPermission: checkExactLocalNotificationPermission,
    listScheduleReminders: async () => {
      if (readCapacitorPlatform() !== 'ios') return listAndroidScheduleReminders();
      const pending = await listPendingLocalNotifications();
      const rules = new Map<string, ScheduleReminder>();
      for (const item of pending) {
        const parsed = readIosReminderExtra(item.extra);
        if (parsed === null || parsed.kind !== 'schedule') continue;
        rules.set(slotKey(parsed.reminder), parsed.reminder);
      }
      return [...rules.values()];
    },
    scheduleReminder: (reminder) => {
      if (readCapacitorPlatform() !== 'ios') return scheduleAndroidReminder(reminder);
      return queueIosReminder(reminder);
    },
    cancelScheduleReminder: async (slot) => {
      if (readCapacitorPlatform() !== 'ios') {
        await cancelAndroidReminder(slot);
        return;
      }
      const ids = await idsForSlot(slot);
      await cancelLocalNotifications(ids);
      await openings?.deleteSlot(slot);
    },
    listPostponedReminders: async () => {
      if (readCapacitorPlatform() !== 'ios') return listPostponedAndroidReminders();
      const pending = await listPendingLocalNotifications();
      const reminders: PostponedScheduleReminder[] = [];
      for (const item of pending) {
        const parsed = readIosReminderExtra(item.extra);
        if (parsed === null || parsed.kind !== 'postponed' || parsed.postponedUntil === undefined) continue;
        reminders.push({
          scheduleId: parsed.reminder.scheduleId,
          plannedDate: parsed.plannedDate,
          plannedTime: parsed.plannedTime,
          postponedUntil: parsed.postponedUntil,
        });
      }
      return reminders;
    },
    schedulePostponedReminder: async (reminder) => {
      if (readCapacitorPlatform() !== 'ios') {
        await schedulePostponedAndroidReminder(reminder);
        return;
      }
      await scheduleIosPostponed(reminder);
    },
    cancelPostponedReminder: async (key) => {
      if (readCapacitorPlatform() !== 'ios') {
        await cancelPostponedAndroidReminder(key);
        return;
      }
      const id = reminderNotificationId('postponed', key.scheduleId, key.plannedDate, key.plannedTime);
      await cancelLocalNotifications([id]);
      await openings?.deleteOccurrence(key);
    },
    listenForReminderOpen: listenForAndroidReminderOpen,
    scheduleLimitReached: () => readCapacitorPlatform() === 'ios' && iosScheduleLimitReached,
  };
}
