import type { IntakeOccurrenceKey } from '../../domain/intakes/intake.js';
import type { IosNoticePlan } from '../../domain/notifications/plan-ios-reminders.js';
import { planIosReminders } from '../../domain/notifications/plan-ios-reminders.js';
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

type IosReminderKind = 'schedule' | 'repeat' | 'postponed';

function toNotificationPlatform(host: CapacitorHostPlatform): NotificationPlatform {
  return host;
}

function slotKey(slot: ScheduleReminderSlot): string {
  return `${slot.scheduleId}\u0000${slot.time}`;
}

function occurrenceKey(key: Pick<IntakeOccurrenceKey, 'scheduleId' | 'plannedDate' | 'plannedTime'>): string {
  return `${key.scheduleId}\u0000${key.plannedDate}\u0000${key.plannedTime}`;
}

export function iosNoticeId(key: string): number {
  let hash = 2166136261;
  for (let index = 0; index < key.length; index += 1) {
    hash ^= key.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  const id = (hash >>> 0) & 0x7fffffff;
  return id === 0 ? 1 : id;
}

export function reminderNotificationId(
  kind: IosReminderKind,
  scheduleId: string,
  plannedDate: string,
  plannedTime: string,
): number {
  return iosNoticeId(`${kind}\u0000${scheduleId}\u0000${plannedDate}\u0000${plannedTime}`);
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
  let lastRules: ScheduleReminder[] = [];
  const activePostponements = new Map<string, PostponedScheduleReminder>();
  let planEpoch = 0;

  function postponementPlanKey(postponement: PostponedScheduleReminder): string {
    return `postponed\u0000${postponement.scheduleId}\u0000${postponement.plannedDate}\u0000${postponement.plannedTime}`;
  }

  function forgetPostponementsOutsideRules(requiredPostponementKey?: string): void {
    const liveSlots = new Set(lastRules.map((rule) => slotKey(rule)));
    for (const [key, postponement] of activePostponements) {
      if (requiredPostponementKey !== undefined && postponementPlanKey(postponement) === requiredPostponementKey) continue;
      if (!liveSlots.has(slotKey({ scheduleId: postponement.scheduleId, time: postponement.plannedTime }))) {
        activePostponements.delete(key);
      }
    }
  }

  function clearIosReminderState(): void {
    planEpoch += 1;
    batch = [];
    lastRules = [];
    activePostponements.clear();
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

  async function acceptIosNotification(plan: IosNoticePlan, token: string): Promise<'accepted' | 'limit' | 'failed'> {
    const id = iosNoticeId(plan.key);
    try {
      await scheduleLocalNotification({
        id,
        title: SCHEDULE_REMINDER_TITLE,
        body: SCHEDULE_REMINDER_BODY,
        on: plan.match,
        extra: { scheduleReminderToken: token },
      });
    } catch (error) {
      const pending = await listPendingLocalNotificationIds();
      if (pending.length >= capacity || isCapacityError(error)) return 'limit';
      return 'failed';
    }
    const pending = await listPendingLocalNotificationIds();
    if (pending.includes(id)) return 'accepted';
    if (pending.length >= capacity) return 'limit';
    return 'failed';
  }

  async function applyIosPlan(requiredPostponementKey?: string): Promise<void> {
    const epoch = planEpoch;
    iosScheduleLimitReached = false;
    iosTechnicalFailure = false;
    forgetPostponementsOutsideRules(requiredPostponementKey);
    const { plans, limited } = planIosReminders({
      rules: lastRules,
      postponements: [...activePostponements.values()],
      now: clock(),
      capacity,
    });
    if (limited) iosScheduleLimitReached = true;
    const wantedIds = new Set(plans.map((plan) => iosNoticeId(plan.key)));
    const pending = await listPendingLocalNotifications();
    const tokenById = new Map<number, string>();
    const staleIds: number[] = [];
    for (const item of pending) {
      const token = readReminderToken(item.extra);
      if (token === null) continue;
      tokenById.set(item.id, token);
      if (!wantedIds.has(item.id)) staleIds.push(item.id);
    }
    if (staleIds.length > 0) await dropNotifications(staleIds);
    const stored = await openings?.list() ?? [];
    for (const row of stored) {
      if (!wantedIds.has(row.notificationId)) await openings?.deleteByNotificationId(row.notificationId);
    }
    for (const plan of plans) {
      if (epoch !== planEpoch) return;
      const id = iosNoticeId(plan.key);
      const token = tokenById.get(id) ?? crypto.randomUUID();
      if (!tokenById.has(id)) {
        const outcome = await acceptIosNotification(plan, token);
        if (outcome === 'failed') {
          iosTechnicalFailure = true;
          throw new Error('schedule-failed');
        }
        if (outcome === 'limit') {
          iosScheduleLimitReached = true;
          throw new Error('schedule-limit');
        }
        tokenById.set(id, token);
      }
      await persistOpening(openingRecord({
        token,
        kind: plan.kind,
        notificationId: id,
        firesAt: plan.nextFire,
        plannedDate: plan.plannedDate,
        plannedTime: plan.plannedTime,
        reminder: plan.reminder,
        postponedUntil: plan.postponedUntil,
      }));
    }
    if (requiredPostponementKey !== undefined) {
      if (!plans.some((plan) => plan.key === requiredPostponementKey)) {
        iosScheduleLimitReached = true;
        throw new Error('schedule-limit');
      }
      return;
    }
    if (limited) throw new Error('schedule-limit');
  }

  function queueIosReminder(reminder: ScheduleReminder): Promise<void> {
    batch.push(reminder);
    if (flushPromise === null) {
      flushPromise = Promise.resolve().then(async () => {
        const epoch = planEpoch;
        const rules = batch.splice(0, batch.length);
        flushPromise = null;
        if (epoch !== planEpoch) return;
        lastRules = rules;
        await applyIosPlan();
      });
    }
    return flushPromise;
  }

  async function scheduleIosPostponed(reminder: PostponedScheduleReminder): Promise<void> {
    const at = new Date(reminder.postponedUntil);
    if (Number.isNaN(at.getTime())) {
      iosTechnicalFailure = true;
      throw new Error('schedule-failed');
    }
    const key = occurrenceKey(reminder);
    activePostponements.set(key, reminder);
    await applyIosPlan(`postponed\u0000${reminder.scheduleId}\u0000${reminder.plannedDate}\u0000${reminder.plannedTime}`);
  }

  async function pautaNotificationIds(items: readonly PendingLocalNotification[]): Promise<number[]> {
    const ids = new Set<number>();
    for (const item of items) {
      if (readReminderToken(item.extra) !== null) ids.add(item.id);
    }
    return [...ids];
  }

  async function remindersFromStore(...kinds: IosReminderKind[]): Promise<ReminderOpeningRecord[]> {
    const pending = new Set(await listPendingLocalNotificationIds());
    const rows = await openings?.list() ?? [];
    return rows.filter((row) => kinds.includes(row.kind) && pending.has(row.notificationId));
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
      for (const row of await remindersFromStore('schedule', 'repeat')) rules.set(slotKey(row.reminder), row.reminder);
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
      lastRules = lastRules.filter((rule) => slotKey(rule) !== slotKey(slot));
      const postponedIds: number[] = [];
      for (const [key, postponement] of activePostponements) {
        if (slotKey({ scheduleId: postponement.scheduleId, time: postponement.plannedTime }) !== slotKey(slot)) continue;
        activePostponements.delete(key);
        postponedIds.push(reminderNotificationId(
          'postponed',
          postponement.scheduleId,
          postponement.plannedDate,
          postponement.plannedTime,
        ));
      }
      const rows = (await openings?.list() ?? []).filter((row) =>
        row.reminder.scheduleId === slot.scheduleId && row.slotTime === slot.time);
      const repeatIds = [iosNoticeId(`repeat\u0000daily\u0000${slot.scheduleId}\u0000${slot.time}`)];
      for (let weekday = 1; weekday <= 7; weekday += 1) {
        repeatIds.push(iosNoticeId(`repeat\u0000weekly\u0000${slot.scheduleId}\u0000${slot.time}\u0000${weekday}`));
      }
      await dropNotifications([...rows.map((row) => row.notificationId), ...postponedIds, ...repeatIds]);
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
      activePostponements.delete(occurrenceKey(key));
      const id = reminderNotificationId('postponed', key.scheduleId, key.plannedDate, key.plannedTime);
      await dropNotifications([id]);
      await openings?.deleteOccurrence(key);
      if (lastRules.length > 0) await applyIosPlan();
    },
    listenForReminderOpen: listenForAndroidReminderOpen,
    dismissPautaNotifications: async () => {
      if (readCapacitorPlatform() !== 'ios') return;
      clearIosReminderState();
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
