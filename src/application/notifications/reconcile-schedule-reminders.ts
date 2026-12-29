import type { ConsentRepository } from '../../domain/consent/consent-repository.js';
import {
  findNextReminder,
  reminderCyclePatternsEqual,
} from '../../domain/notifications/find-next-reminder.js';
import { scheduleGeneratesIntakes } from '../../domain/schedules/schedule-kind.js';
import type {
  PostponedScheduleReminder,
  ScheduleReminder,
  ScheduleReminderScheduler,
  ScheduleReminderSlot,
} from '../../domain/notifications/notification-scheduler.js';
import {
  isPostponementActive,
  validateReminderPostponementEligibility,
} from '../../domain/notifications/reminder-postponement.js';
import type { ReminderPostponementRepository } from '../../domain/notifications/reminder-postponement-repository.js';
import type { IntakeOccurrenceKey } from '../../domain/intakes/intake.js';
import type { IntakeRepository, IntakeScheduleSource } from '../../domain/intakes/intake-repository.js';
import type { ProductRepository } from '../../domain/products/product-repository.js';
import type { ScheduleRepository } from '../../domain/schedules/schedule-repository.js';
import { technicalUnexpected, type Result } from '../result.js';
import { hasCurrentPrivacyConsent } from '../consent/privacy-purpose.js';

export type ScheduleReminderData = {
  consent: ConsentRepository;
  products: ProductRepository;
  schedules: ScheduleRepository;
  intakeSchedules: IntakeScheduleSource;
  intakes: IntakeRepository;
  postponements: ReminderPostponementRepository;
  clock: () => Date;
};

async function reminderBoundsForSchedule(
  source: IntakeScheduleSource,
  schedule: { id: string; endDate: string | null; scheduleKind: string },
): Promise<{ validThroughInstant?: string } | undefined> {
  if (schedule.endDate === null || schedule.scheduleKind !== 'continuous') return undefined;
  const versions = await source.findVersionsByScheduleId(schedule.id);
  if (versions.length === 0) return undefined;
  const latest = versions[versions.length - 1];
  if (latest.schedule.scheduleKind !== 'continuous' || latest.schedule.endDate !== schedule.endDate) {
    return undefined;
  }
  for (const period of latest.validity) {
    if (period.through === schedule.endDate && period.throughInstant !== undefined) {
      return { validThroughInstant: period.throughInstant };
    }
  }
  return undefined;
}

export type ReconcileScheduleRemindersDeps = ScheduleReminderData & {
  notifications: ScheduleReminderScheduler;
};

export type ReminderStatus =
  | { availability: 'unsupported' | 'consent-required' | 'prompt' | 'denied' }
  | { availability: 'enabled'; exact: boolean; limited?: true };

function slotKey(slot: ScheduleReminderSlot): string {
  return JSON.stringify([slot.scheduleId, slot.time]);
}

function occurrenceKey(key: IntakeOccurrenceKey): string {
  return JSON.stringify([key.scheduleId, key.plannedDate, key.plannedTime]);
}

function sameRule(current: ScheduleReminder, desired: ScheduleReminder): boolean {
  return current.scheduleKind === desired.scheduleKind &&
    reminderCyclePatternsEqual(current.cyclePattern, desired.cyclePattern) &&
    current.frequency === desired.frequency &&
    current.startDate === desired.startDate &&
    current.endDate === desired.endDate &&
    current.weekdays.length === desired.weekdays.length &&
    current.weekdays.every((day) => desired.weekdays.includes(day));
}

async function findDesiredReminders(deps: ScheduleReminderData) {
  const [schedules, products] = await Promise.all([deps.schedules.findAll(), deps.products.findAll()]);
  const activeProducts = new Set(products.filter((product) => product.active).map((product) => product.id));
  const now = deps.clock();
  const beforeToday = new Date(now);
  beforeToday.setHours(0, 0, 0, 0);
  beforeToday.setTime(beforeToday.getTime() - 1);
  const desired = new Map<string, { reminder: ScheduleReminder; future: boolean }>();

  for (const schedule of schedules) {
    if (
      schedule.status !== 'active' ||
      !activeProducts.has(schedule.productId) ||
      !scheduleGeneratesIntakes(schedule.scheduleKind) ||
      schedule.times.length === 0
    ) {
      continue;
    }
    const bounds = await reminderBoundsForSchedule(deps.intakeSchedules, schedule);
    for (const time of schedule.times) {
      const occurrence = findNextReminder(schedule, beforeToday, time, bounds);
      if (occurrence === null) continue;
      const reminder = {
        scheduleId: schedule.id,
        time,
        scheduleKind: schedule.scheduleKind,
        cyclePattern: schedule.cyclePattern,
        frequency: schedule.frequency,
        weekdays: schedule.weekdays,
        startDate: schedule.startDate,
        endDate: schedule.endDate,
      };
      // A notice delivered today can still be opened, but past hours are never scheduled.
      desired.set(slotKey(reminder), {
        reminder,
        future: occurrence > now || findNextReminder(schedule, now, time, bounds) !== null,
      });
    }
  }
  return desired;
}

export async function reconcileScheduleReminders(
  deps: ReconcileScheduleRemindersDeps,
  options: { requestPermission?: boolean } = {},
): Promise<Result<ReminderStatus>> {
  const { notifications } = deps;
  try {
    const platform = notifications.platform();
    if (platform !== 'android' && platform !== 'ios') {
      return { ok: true, value: { availability: 'unsupported' } };
    }
    const granted = hasCurrentPrivacyConsent(await deps.consent.findCurrent());
    if (!granted) {
      const current = await notifications.listScheduleReminders();
      if (platform === 'ios') await notifications.dismissPautaNotifications();
      await cancelReminders(notifications, current);
      await cancelAllPostponedReminders(deps);
      return { ok: true, value: { availability: 'consent-required' } };
    }

    let display = await notifications.checkPermission();
    if (options.requestPermission && (display === 'prompt' || display === 'prompt-with-rationale')) {
      await notifications.requestPermission();
      display = await notifications.checkPermission();
    }
    const current = await notifications.listScheduleReminders();
    if (display !== 'granted') {
      if (platform === 'ios') await notifications.dismissPautaNotifications();
      await cancelReminders(notifications, current);
      await cancelAllPostponedReminders(deps);
      return { ok: true, value: { availability: display === 'denied' ? 'denied' : 'prompt' } };
    }

    const desired = await findDesiredReminders(deps);
    const obsolete: ScheduleReminderSlot[] = [];
    for (const reminder of current) {
      const key = slotKey(reminder);
      const target = desired.get(key);
      if (target && sameRule(reminder, target.reminder)) {
        if (platform !== 'ios') desired.delete(key);
      } else {
        obsolete.push(reminder);
      }
    }
    await cancelReminders(notifications, obsolete);

    let schedulingFailed = false;
    let hitLimit = false;
    if (platform === 'ios') {
      const queued: Promise<void>[] = [];
      for (const target of desired.values()) {
        queued.push(notifications.scheduleReminder(target.reminder));
      }
      try {
        await Promise.all(queued);
      } catch {
        if (notifications.scheduleLimitReached()) hitLimit = true;
        else schedulingFailed = true;
      }
      if (!schedulingFailed && notifications.scheduleLimitReached()) hitLimit = true;
    } else {
      for (const target of desired.values()) {
        if (!target.future) continue;
        try {
          await notifications.scheduleReminder(target.reminder);
        } catch {
          schedulingFailed = true;
        }
      }
    }
    if (schedulingFailed && !hitLimit) return technicalUnexpected();
    try {
      await reconcilePostponedReminders(deps);
    } catch {
      if (notifications.scheduleLimitReached()) hitLimit = true;
      else return technicalUnexpected();
    }
    if (hitLimit) {
      const [rules, postponed] = await Promise.all([
        notifications.listScheduleReminders(),
        notifications.listPostponedReminders(),
      ]);
      if (rules.length === 0 && postponed.length === 0) return technicalUnexpected();
    }
    const exact = (await notifications.checkExactPermission()) === 'granted';
    return {
      ok: true,
      value: hitLimit
        ? { availability: 'enabled', exact, limited: true }
        : { availability: 'enabled', exact },
    };
  } catch {
    return technicalUnexpected();
  }
}

async function cancelReminders(notifications: ScheduleReminderScheduler, reminders: ScheduleReminderSlot[]) {
  let cancellationFailed = false;
  for (const { scheduleId, time } of reminders) {
    try {
      await notifications.cancelScheduleReminder({ scheduleId, time });
    } catch {
      cancellationFailed = true;
    }
  }
  if (cancellationFailed) throw new Error('Could not cancel all schedule reminders');
}

async function cancelAllPostponedReminders(deps: ReconcileScheduleRemindersDeps): Promise<void> {
  const current = await deps.notifications.listPostponedReminders();
  let cancellationFailed = false;
  for (const reminder of current) {
    try {
      await deps.notifications.cancelPostponedReminder(reminder);
    } catch {
      cancellationFailed = true;
    }
  }
  if (cancellationFailed) throw new Error('Could not cancel all postponed reminders');
}

async function reconcilePostponedReminders(deps: ReconcileScheduleRemindersDeps): Promise<void> {
  const now = deps.clock();
  const [stored, schedules, products, scheduled] = await Promise.all([
    deps.postponements.findAll(),
    deps.schedules.findAll(),
    deps.products.findAll(),
    deps.notifications.listPostponedReminders(),
  ]);
  const scheduleById = new Map(schedules.map((schedule) => [schedule.id, schedule]));
  const productById = new Map(products.map((product) => [product.id, product]));
  const desired = new Map<string, PostponedScheduleReminder>();

  for (const postponement of stored) {
    const intake = await deps.intakes.findByKey(postponement);
    const schedule = scheduleById.get(postponement.scheduleId) ?? null;
    const product = schedule === null ? null : productById.get(schedule.productId) ?? null;
    const invalid = validateReminderPostponementEligibility(
      intake,
      schedule,
      product?.active ?? false,
    );
    if (invalid !== null || !isPostponementActive(postponement, now)) {
      await deps.postponements.deleteByOccurrence(postponement);
      try {
        await deps.notifications.cancelPostponedReminder(postponement);
      } catch {
        throw new Error('Could not cancel invalid postponed reminder');
      }
      continue;
    }
    desired.set(occurrenceKey(postponement), postponement);
  }

  const obsolete: PostponedScheduleReminder[] = [];
  for (const reminder of scheduled) {
    const key = occurrenceKey(reminder);
    const target = desired.get(key);
    if (target && target.postponedUntil === reminder.postponedUntil) {
      desired.delete(key);
    } else {
      obsolete.push(reminder);
    }
  }

  let mutationFailed = false;
  for (const reminder of obsolete) {
    try {
      await deps.notifications.cancelPostponedReminder(reminder);
    } catch {
      mutationFailed = true;
    }
  }
  for (const reminder of desired.values()) {
    try {
      await deps.notifications.schedulePostponedReminder(reminder);
    } catch {
      mutationFailed = true;
    }
  }
  if (mutationFailed) throw new Error('Could not sync postponed reminders');
}
