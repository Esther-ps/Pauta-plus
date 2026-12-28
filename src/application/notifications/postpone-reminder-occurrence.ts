import {
  consentRequired,
  intakeNotFound,
  notificationUnavailable,
  reminderPostponeIntervalInvalid,
} from '../../domain/errors/catalog.js';
import {
  computePostponedUntil,
  isAllowedPostponeInterval,
  validateReminderPostponementEligibility,
  type ReminderPostponement,
} from '../../domain/notifications/reminder-postponement.js';
import type { IntakeOccurrenceKey } from '../../domain/intakes/intake.js';
import { hasCurrentPrivacyConsent } from '../consent/privacy-purpose.js';
import { technicalUnexpected, type Result } from '../result.js';
import { reconcileScheduleReminders, type ReconcileScheduleRemindersDeps } from './reconcile-schedule-reminders.js';

export type PostponeReminderOccurrenceInput = IntakeOccurrenceKey & Readonly<{
  intervalMinutes: number;
}>;

export async function postponeReminderOccurrence(
  deps: ReconcileScheduleRemindersDeps,
  input: PostponeReminderOccurrenceInput,
): Promise<Result<ReminderPostponement>> {
  const platform = deps.notifications.platform();
  if (platform !== 'android' && platform !== 'ios') {
    return { ok: false, ...notificationUnavailable() };
  }
  if (!isAllowedPostponeInterval(input.intervalMinutes)) {
    return { ok: false, ...reminderPostponeIntervalInvalid() };
  }
  try {
    if (!hasCurrentPrivacyConsent(await deps.consent.findCurrent())) {
      return { ok: false, ...consentRequired() };
    }
    const intake = await deps.intakes.findByKey(input);
    if (intake === null) {
      return { ok: false, ...intakeNotFound() };
    }
    const schedule = await deps.schedules.findById(input.scheduleId);
    const product = schedule === null ? null : await deps.products.findById(schedule.productId);
    const eligibility = validateReminderPostponementEligibility(
      intake,
      schedule,
      product?.active ?? false,
    );
    if (eligibility !== null) return { ok: false, ...eligibility };

    const postponement: ReminderPostponement = {
      scheduleId: input.scheduleId,
      plannedDate: input.plannedDate,
      plannedTime: input.plannedTime,
      postponedUntil: computePostponedUntil(deps.clock(), input.intervalMinutes, intake.plannedAt),
    };
    await deps.postponements.save(postponement);
    const reconciled = await reconcileScheduleReminders(deps);
    if (!reconciled.ok) {
      if (platform === 'ios') await deps.postponements.deleteByOccurrence(postponement);
      return reconciled;
    }
    if (platform === 'ios') {
      const placed = (await deps.notifications.listPostponedReminders()).some((item) =>
        item.scheduleId === postponement.scheduleId &&
        item.plannedDate === postponement.plannedDate &&
        item.plannedTime === postponement.plannedTime &&
        item.postponedUntil === postponement.postponedUntil);
      if (!placed) {
        await deps.postponements.deleteByOccurrence(postponement);
        return technicalUnexpected();
      }
    }
    return { ok: true, value: postponement };
  } catch {
    return technicalUnexpected();
  }
}