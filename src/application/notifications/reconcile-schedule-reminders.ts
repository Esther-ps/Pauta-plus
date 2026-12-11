import type { ConsentRepository } from '../../domain/consent/consent-repository.js';
import { findNextReminder } from '../../domain/notifications/find-next-reminder.js';
import type {
  ScheduleReminder,
  ScheduleReminderScheduler,
  ScheduleReminderSlot,
} from '../../domain/notifications/notification-scheduler.js';
import type { ProductRepository } from '../../domain/products/product-repository.js';
import type { ScheduleRepository } from '../../domain/schedules/schedule-repository.js';
import { technicalUnexpected, type Result } from '../result.js';
import { hasCurrentPrivacyConsent } from '../consent/privacy-purpose.js';

export type ScheduleReminderData = {
  consent: ConsentRepository;
  products: ProductRepository;
  schedules: ScheduleRepository;
  clock: () => Date;
};

export type ReconcileScheduleRemindersDeps = ScheduleReminderData & {
  notifications: ScheduleReminderScheduler;
};

export type ReminderStatus =
  | { availability: 'unsupported' | 'consent-required' | 'prompt' | 'denied' }
  | { availability: 'enabled'; exact: boolean };

function slotKey(slot: ScheduleReminderSlot): string {
  return JSON.stringify([slot.scheduleId, slot.time]);
}

function sameRule(current: ScheduleReminder, desired: ScheduleReminder): boolean {
  return current.frequency === desired.frequency &&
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
    if (schedule.status !== 'active' || !activeProducts.has(schedule.productId)) continue;
    for (const time of schedule.times) {
      const occurrence = findNextReminder(schedule, beforeToday, time);
      if (occurrence === null) continue;
      const reminder = {
        scheduleId: schedule.id,
        time,
        frequency: schedule.frequency,
        weekdays: schedule.weekdays,
        startDate: schedule.startDate,
        endDate: schedule.endDate,
      };
      // A notice delivered today can still be opened, but past hours are never scheduled.
      desired.set(slotKey(reminder), { reminder, future: occurrence > now || findNextReminder(schedule, now, time) !== null });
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
    if (notifications.platform() !== 'android') {
      return { ok: true, value: { availability: 'unsupported' } };
    }
    const granted = hasCurrentPrivacyConsent(await deps.consent.findCurrent());
    if (!granted) {
      const current = await notifications.listScheduleReminders();
      await cancelReminders(notifications, current);
      return { ok: true, value: { availability: 'consent-required' } };
    }

    let display = await notifications.checkPermission();
    if (options.requestPermission && (display === 'prompt' || display === 'prompt-with-rationale')) {
      await notifications.requestPermission();
      display = await notifications.checkPermission();
    }
    const current = await notifications.listScheduleReminders();
    if (display !== 'granted') {
      await cancelReminders(notifications, current);
      return { ok: true, value: { availability: display === 'denied' ? 'denied' : 'prompt' } };
    }

    const desired = await findDesiredReminders(deps);
    const obsolete: ScheduleReminderSlot[] = [];
    for (const reminder of current) {
      const key = slotKey(reminder);
      const target = desired.get(key);
      if (target && sameRule(reminder, target.reminder)) {
        desired.delete(key);
      } else {
        obsolete.push(reminder);
      }
    }
    await cancelReminders(notifications, obsolete);

    let schedulingFailed = false;
    for (const target of desired.values()) {
      if (!target.future) continue;
      try {
        await notifications.scheduleReminder(target.reminder);
      } catch {
        schedulingFailed = true;
      }
    }
    if (schedulingFailed) return technicalUnexpected();
    const exact = (await notifications.checkExactPermission()) === 'granted';
    return { ok: true, value: { availability: 'enabled', exact } };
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
