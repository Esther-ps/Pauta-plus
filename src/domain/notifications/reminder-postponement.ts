import type { Intake, IntakeOccurrenceKey } from '../intakes/intake.js';
import { scheduleGeneratesIntakes } from '../schedules/schedule-kind.js';
import type { Schedule } from '../schedules/schedule.js';
import { intakeNotFound, reminderPostponeNotAllowed } from '../errors/catalog.js';
import type { DomainError } from '../errors/domain-error.js';

export const REMINDER_POSTPONE_INTERVAL_MINUTES = [5, 10, 15, 30] as const;

export type ReminderPostponeIntervalMinutes = (typeof REMINDER_POSTPONE_INTERVAL_MINUTES)[number];

export type ReminderPostponement = IntakeOccurrenceKey & Readonly<{
  postponedUntil: string;
}>;

export function isAllowedPostponeInterval(minutes: number): minutes is ReminderPostponeIntervalMinutes {
  return (REMINDER_POSTPONE_INTERVAL_MINUTES as readonly number[]).includes(minutes);
}

export function computePostponedUntil(
  now: Date,
  minutes: ReminderPostponeIntervalMinutes,
  plannedAt: string,
): string {
  const fromNow = new Date(now.getTime() + minutes * 60_000);
  const planned = new Date(plannedAt);
  return new Date(Math.max(fromNow.getTime(), planned.getTime())).toISOString();
}

export function validateReminderPostponementEligibility(
  intake: Intake | null,
  schedule: Pick<Schedule, 'status' | 'scheduleKind'> | null,
  productActive: boolean,
): DomainError | null {
  if (intake === null) return intakeNotFound();
  if (intake.status !== 'pending') return reminderPostponeNotAllowed();
  if (schedule === null || schedule.status !== 'active' || !scheduleGeneratesIntakes(schedule.scheduleKind)) {
    return reminderPostponeNotAllowed();
  }
  if (!productActive) return reminderPostponeNotAllowed();
  return null;
}

export function isPostponementActive(postponement: ReminderPostponement, now: Date): boolean {
  return postponement.postponedUntil > now.toISOString();
}

/** Matches Android {@code PostponedReminderAlarms.fire} due validation (millisecond precision). */
export function shouldDeliverPostponedReminderAlarm(
  dueEpochMs: number,
  postponedUntil: string,
  now: Date,
): boolean {
  const nowMs = now.getTime();
  const untilMs = Date.parse(postponedUntil);
  return nowMs >= dueEpochMs && dueEpochMs === untilMs;
}