import { civilDateAt } from '../../domain/intakes/intake.js';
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
import type { CapacitorHostPlatform } from '../../platform/notifications/capacitor-host-platform.js';
import {
  cancelAndroidReminder,
  cancelLocalNotifications,
  cancelPostponedAndroidReminder,
  checkExactLocalNotificationPermission,
  checkLocalNotificationPermission,
  listAndroidScheduleReminders,
  listDeliveredLocalNotifications,
  listPendingLocalNotificationIds,
  listPendingLocalNotifications,
  listPostponedAndroidReminders,
  listenForAndroidReminderOpen,
  readCapacitorPlatform,
  removeDeliveredLocalNotifications,
  requestLocalNotificationPermission,
  scheduleAndroidReminder,
  scheduleLocalNotification,
  schedulePostponedAndroidReminder,
} from '../../platform/notifications/capacitor-local-notifications.js';
import type { PendingLocalNotification } from '../../platform/notifications/capacitor-local-notifications.js';
import type { ReminderOpeningRecord, ReminderOpeningStore } from './sqlite-reminder-opening-store.js';

export const SCHEDULE_REMINDER_TITLE = 'Recordatorio de pauta+';
export const SCHEDULE_REMINDER_BODY = 'Abre la aplicación para consultar el detalle.';
export const IOS_PENDING_NOTIFICATION_CAP = 64;

const TOKEN_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

type IosReminderKind = 'schedule' | 'postponed';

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

function readReminderToken(extra: unknown): string | null {
  if (typeof extra !== 'object' || extra === null) return null;
  const token = (extra as Record<string, unknown>).scheduleReminderToken;
  return typeof token === 'string' && TOKEN_PATTERN.test(token) ? token : null;
}

function isCapacityError(error: unknown): boolean {
  const message = error instanceof Error ? error.message : String(error);
  return /limit|too many|maximum|quota|exceed/i.test(message);
}

function openingRecord(input: {
  token: string;
  kind: IosReminderKind;
  notificationId: number;
  firesAt: Date;
  plannedDate: string;
  plannedTime: string;
  reminder: ScheduleReminder;
  postponedUntil: string | null;
}): ReminderOpeningRecord {
  return {
    token: input.token,
    kind: input.kind,
    notificationId: input.notificationId,
    firesAt: input.firesAt.toISOString(),
    occurrence: {
      scheduleId: input.reminder.scheduleId,
      plannedDate: input.plannedDate,
      plannedTime: input.plannedTime,
    },
    slotTime: input.reminder.time,
    reminder: input.reminder,
    postponedUntil: input.postponedUntil,
  };
}

export function createCapacitorNotificationScheduler(options?: {
  clock?: () => Date;
  openings?: ReminderOpeningStore;
  pendingCapacity?: number;
}): ScheduleReminderScheduler {
  const clock = options?.clock ?? (() => new Date());
  const openings = options?.openings;
  const capacity = options?.pendingCapacity ?? IOS_PENDING_NOTIFICATION_CAP;
  let iosScheduleLimitReached = false;
  let iosTechnicalFailure = false;
  let batch: ScheduleReminder[] = [];
  let flushPromise: Promise<void> | null = null;

  async function trackedPending(): Promise<{ id: number; firesAt: number }[]> {
    const [pending, rows] = await Promise.all([
      listPendingLocalNotifications(),
      openings?.list() ?? Promise.resolve([]),
    ]);
    const byId = new Map(rows.map((row) => [row.notificationId, row]));
    const byToken = new Map(rows.map((row) => [row.token, row]));
    const tracked: { id: number; firesAt: number }[] = [];
    for (const item of pending) {
      const token = readReminderToken(item.extra);
      const row = byId.get(item.id) ?? (token === null ? undefined : byToken.get(token));
      if (row === undefined) continue;
      const firesAt = Date.parse(row.firesAt);
      if (Number.isNaN(firesAt)) continue;
      tracked.push({ id: item.id, firesAt });
    }
    return tracked;
  }

  async function dropNotifications(ids: readonly number[]): Promise<void> {
    await cancelLocalNotifications(ids);
    if (readCapacitorPlatform() === 'ios') await removeDeliveredLocalNotifications(ids);
  }

  async function persistOpening(record: ReminderOpeningRecord): Promise<void> {
    try {
      await openings?.save(record);
    } catch {
      await cancelLocalNotifications([record.notificationId]);
      iosTechnicalFailure = true;
      throw new Error('schedule-failed');
    }
  }

  async function evictFarthestIfSooner(at: Date): Promise<boolean> {
    const tracked = await trackedPending();
    if (tracked.length === 0) return false;
    const farthest = tracked.reduce((best, item) => (item.firesAt > best.firesAt ? item : best));
    if (at.getTime() >= farthest.firesAt) return false;
    await dropNotifications([farthest.id]);
    await openings?.deleteByNotificationId(farthest.id);
    iosScheduleLimitReached = true;
    return true;
  }

  async function acceptIosNotification(input: {
    id: number;
    at: Date;
    token: string;
  }): Promise<'accepted' | 'limit' | 'failed'> {
    try {
      await scheduleLocalNotification({
        id: input.id,
        title: SCHEDULE_REMINDER_TITLE,
        body: SCHEDULE_REMINDER_BODY,
        at: input.at,
        extra: { scheduleReminderToken: input.token },
      });
    } catch (error) {
      const pending = await listPendingLocalNotificationIds();
      if (pending.length >= capacity || isCapacityError(error)) return 'limit';
      return 'failed';
    }
    const pending = await listPendingLocalNotificationIds();
    if (pending.includes(input.id)) return 'accepted';
    if (pending.length >= capacity) return 'limit';
    return 'failed';
  }

  async function placeIosNotification(record: ReminderOpeningRecord, at: Date): Promise<'accepted' | 'limit'> {
    const pending = await listPendingLocalNotificationIds();
    if (!pending.includes(record.notificationId)) {
      if (pending.length >= capacity) {
        const evicted = await evictFarthestIfSooner(at);
        if (!evicted) {
          iosScheduleLimitReached = true;
          return 'limit';
        }
      }
      const outcome = await acceptIosNotification({ id: record.notificationId, at, token: record.token });
      if (outcome === 'failed') {
        iosTechnicalFailure = true;
        throw new Error('schedule-failed');
      }
      if (outcome === 'limit') {
        const evicted = await evictFarthestIfSooner(at);
        if (!evicted) {
          iosScheduleLimitReached = true;
          return 'limit';
        }
        const retry = await acceptIosNotification({ id: record.notificationId, at, token: record.token });
        if (retry === 'failed') {
          iosTechnicalFailure = true;
          throw new Error('schedule-failed');
        }
        if (retry !== 'accepted') {
          iosScheduleLimitReached = true;
          return 'limit';
        }
      }
    }
    await persistOpening(record);
    return 'accepted';
  }

  async function expandIosReminders(rules: readonly ScheduleReminder[]): Promise<void> {
    iosScheduleLimitReached = false;
    iosTechnicalFailure = false;
    if (rules.length === 0) return;
    const now = clock();
    const wanted = new Map<string, ScheduleReminder>();
    for (const reminder of rules) wanted.set(slotKey(reminder), reminder);
    const pending = await listPendingLocalNotifications();
    const pendingIds = new Set(pending.map((item) => item.id));
    const tokenById = new Map<number, string>();
    for (const item of pending) {
      const token = readReminderToken(item.extra);
      if (token !== null) tokenById.set(item.id, token);
    }
    const stored = await openings?.list() ?? [];
    const postponedKeys = new Set<string>();
    for (const row of stored) {
      if (row.kind === 'postponed' && pendingIds.has(row.notificationId)) {
        postponedKeys.add(occurrenceKey(row.occurrence));
      }
      if (row.kind !== 'schedule' || !pendingIds.has(row.notificationId) || !wanted.has(slotKey(row.reminder))) continue;
      const at = Date.parse(row.firesAt);
      if (!Number.isNaN(at) && at <= now.getTime()) {
        await dropNotifications([row.notificationId]);
        pendingIds.delete(row.notificationId);
        await openings?.deleteOccurrence(row.occurrence);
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
      if (postponedKeys.has(key)) {
        const postponedId = reminderNotificationId('postponed', reminder.scheduleId, bestDate, plannedTime);
        if ((await listPendingLocalNotificationIds()).includes(postponedId)) continue;
        postponedKeys.delete(key);
      }
      const token = tokenById.get(id) ?? crypto.randomUUID();
      const record = openingRecord({
        token,
        kind: 'schedule',
        notificationId: id,
        firesAt: bestAt,
        plannedDate: bestDate,
        plannedTime,
        reminder,
        postponedUntil: null,
      });
      const outcome = await placeIosNotification(record, bestAt);
      if (outcome === 'limit') throw new Error('schedule-limit');
      pendingIds.add(id);
      tokenById.set(id, token);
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
    iosTechnicalFailure = false;
    const at = new Date(reminder.postponedUntil);
    if (Number.isNaN(at.getTime())) {
      iosTechnicalFailure = true;
      throw new Error('schedule-failed');
    }
    const scheduleNotificationId = reminderNotificationId(
      'schedule', reminder.scheduleId, reminder.plannedDate, reminder.plannedTime,
    );
    const id = reminderNotificationId('postponed', reminder.scheduleId, reminder.plannedDate, reminder.plannedTime);
    const stored = await openings?.list() ?? [];
    const existing = stored.find((row) =>
      row.occurrence.scheduleId === reminder.scheduleId &&
      row.occurrence.plannedDate === reminder.plannedDate &&
      row.occurrence.plannedTime === reminder.plannedTime);
    const pendingIds = await listPendingLocalNotificationIds();
    const blocking = pendingIds.filter((pendingId) => pendingId !== scheduleNotificationId && pendingId !== id);
    if (blocking.length >= capacity) {
      const farthest = (await trackedPending())
        .filter((item) => item.id !== scheduleNotificationId && item.id !== id)
        .reduce<{ id: number; firesAt: number } | null>((best, item) => (
          best === null || item.firesAt > best.firesAt ? item : best
        ), null);
      if (farthest === null || at.getTime() >= farthest.firesAt) {
        iosScheduleLimitReached = true;
        throw new Error('schedule-limit');
      }
      await dropNotifications([farthest.id]);
      await openings?.deleteByNotificationId(farthest.id);
      iosScheduleLimitReached = true;
    }
    const released = existing?.kind === 'schedule' && pendingIds.includes(scheduleNotificationId) ? existing : null;
    if (pendingIds.includes(scheduleNotificationId)) await dropNotifications([scheduleNotificationId]);
    const pending = await listPendingLocalNotifications();
    const current = pending.find((item) => item.id === id);
    const token = (current === undefined ? null : readReminderToken(current.extra)) ?? crypto.randomUUID();
    const rule = existing?.reminder ?? {
      scheduleId: reminder.scheduleId,
      time: reminder.plannedTime,
      scheduleKind: 'temporary' as const,
      cyclePattern: null,
      frequency: 'daily' as const,
      weekdays: [],
      startDate: reminder.plannedDate,
      endDate: null,
    };
    try {
      const outcome = await placeIosNotification(openingRecord({
        token,
        kind: 'postponed',
        notificationId: id,
        firesAt: at,
        plannedDate: reminder.plannedDate,
        plannedTime: reminder.plannedTime,
        reminder: rule,
        postponedUntil: reminder.postponedUntil,
      }), at);
      if (outcome === 'limit') {
        iosScheduleLimitReached = true;
        throw new Error('schedule-limit');
      }
    } catch (error) {
      if (released !== null) {
        try {
          await placeIosNotification(released, new Date(released.firesAt));
        } catch {
          // The postponed notice was not accepted; restoring the original is best-effort.
        }
      }
      throw error;
    }
  }

  async function pautaNotificationIds(items: readonly PendingLocalNotification[]): Promise<number[]> {
    const ids = new Set<number>();
    for (const item of items) {
      if (readReminderToken(item.extra) !== null) ids.add(item.id);
    }
    return [...ids];
  }

  async function remindersFromStore(kind: IosReminderKind): Promise<ReminderOpeningRecord[]> {
    const pending = new Set(await listPendingLocalNotificationIds());
    const rows = await openings?.list() ?? [];
    return rows.filter((row) => row.kind === kind && pending.has(row.notificationId));
  }

  return {
    platform: () => toNotificationPlatform(readCapacitorPlatform()),
    requestPermission: async (): Promise<NotificationPermission> => requestLocalNotificationPermission(),
    schedule: async (input: ScheduleNotificationInput): Promise<void> => scheduleLocalNotification(input),
    pendingIds: async (): Promise<number[]> => listPendingLocalNotificationIds(),
    cancel: async (id: number): Promise<void> => dropNotifications([id]),
    checkPermission: checkLocalNotificationPermission,
    checkExactPermission: checkExactLocalNotificationPermission,
    listScheduleReminders: async () => {
      if (readCapacitorPlatform() !== 'ios') return listAndroidScheduleReminders();
      const rules = new Map<string, ScheduleReminder>();
      for (const row of await remindersFromStore('schedule')) rules.set(slotKey(row.reminder), row.reminder);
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
      const rows = (await openings?.list() ?? []).filter((row) =>
        row.reminder.scheduleId === slot.scheduleId && row.slotTime === slot.time);
      await dropNotifications(rows.map((row) => row.notificationId));
      await openings?.deleteSlot(slot);
    },
    listPostponedReminders: async () => {
      if (readCapacitorPlatform() !== 'ios') return listPostponedAndroidReminders();
      return (await remindersFromStore('postponed')).flatMap((row) => (
        row.postponedUntil === null ? [] : [{
          scheduleId: row.occurrence.scheduleId,
          plannedDate: row.occurrence.plannedDate,
          plannedTime: row.occurrence.plannedTime,
          postponedUntil: row.postponedUntil,
        }]
      ));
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
      await dropNotifications([id]);
      await openings?.deleteOccurrence(key);
    },
    listenForReminderOpen: listenForAndroidReminderOpen,
    dismissPautaNotifications: async () => {
      if (readCapacitorPlatform() !== 'ios') return;
      const [pending, delivered] = await Promise.all([
        listPendingLocalNotifications(),
        listDeliveredLocalNotifications(),
      ]);
      await cancelLocalNotifications(await pautaNotificationIds(pending));
      await removeDeliveredLocalNotifications(await pautaNotificationIds(delivered));
      await openings?.deleteAll();
    },
    scheduleLimitReached: () =>
      readCapacitorPlatform() === 'ios' && iosScheduleLimitReached && !iosTechnicalFailure,
  };
}
