import { isCycleActiveOnDate, type ScheduleKind } from '../schedules/schedule-kind.js';
import type { Schedule, ScheduleWeekday } from '../schedules/schedule.js';

export type IntakeStatus = 'pending' | 'taken' | 'skipped' | 'unrecorded';
export type IntakeOrigin = 'scheduled' | 'as_needed';

export type Intake = Readonly<{
  scheduleId: string;
  plannedDate: string;
  plannedTime: string;
  occurrenceSeq: number;
  plannedAt: string;
  actualAt: string | null;
  status: IntakeStatus;
  productId: string;
  productName: string;
  doseAmount: string;
  doseUnit: string;
  intakeOrigin: IntakeOrigin;
  scheduleKindAtRecord: ScheduleKind;
}>;

export type IntakeSchedule = Pick<Schedule,
  | 'id'
  | 'productId'
  | 'doseAmount'
  | 'doseUnit'
  | 'scheduleKind'
  | 'cyclePattern'
  | 'times'
  | 'frequency'
  | 'weekdays'
  | 'startDate'
  | 'endDate'
  | 'status'
>;

export type IntakeSnapshot = Pick<Intake,
  'productId' | 'productName' | 'doseAmount' | 'doseUnit'
>;

export type IntakeOccurrenceKey = Readonly<{
  scheduleId: string;
  plannedDate: string;
  plannedTime: string;
  occurrenceSeq?: number;
}>;

export function intakeOccurrenceSeq(key: IntakeOccurrenceKey): number {
  return key.occurrenceSeq ?? 0;
}

// Closed intervals retain the occurrence due at the instant of the change.
export type ScheduleValidity = Readonly<{
  from: string;
  through: string | null;
  fromInstant?: string;
  throughInstant?: string;
}>;

export function intakeKey(intake: IntakeOccurrenceKey): string {
  return `${intake.scheduleId}\u0000${intake.plannedDate}\u0000${intake.plannedTime}\u0000${intakeOccurrenceSeq(intake)}`;
}

function dateParts(date: string): [number, number, number] {
  return date.split('-').map(Number) as [number, number, number];
}

export function civilDateAt(date: Date): string {
  return `${String(date.getFullYear()).padStart(4, '0')}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

export function plannedIntakeInstant(date: string, time: string): Date | null {
  const occurrence = new Date(`${date}T${time}:00`);
  const [year, month, day] = dateParts(date);
  const [hour, minute] = time.split(':').map(Number);
  // Match reminder behavior: skip nonexistent civil times and use the first repeated time.
  if (occurrence.getFullYear() !== year || occurrence.getMonth() + 1 !== month || occurrence.getDate() !== day || occurrence.getHours() !== hour || occurrence.getMinutes() !== minute) return null;
  const earlier = new Date(occurrence.getTime() - 60 * 60 * 1000);
  if (earlier.getFullYear() === year && earlier.getMonth() + 1 === month && earlier.getDate() === day && earlier.getHours() === hour && earlier.getMinutes() === minute) return earlier;
  return occurrence;
}

function matchesDay(schedule: IntakeSchedule, date: string): boolean {
  if (date < schedule.startDate || (schedule.frequency === 'once' && date !== schedule.startDate) || (schedule.endDate !== null && date > schedule.endDate)) return false;
  if (schedule.scheduleKind === 'cyclic' && schedule.cyclePattern !== null) {
    if (!isCycleActiveOnDate(schedule.startDate, schedule.cyclePattern, date)) return false;
  }
  if (schedule.frequency !== 'weekly') return true;
  const [year, month, day] = dateParts(date);
  const weekday = (new Date(Date.UTC(year, month - 1, day)).getUTCDay() || 7) as ScheduleWeekday;
  return schedule.weekdays.includes(weekday);
}

export function isScheduleValidOn(date: string, schedule: IntakeSchedule, validity: readonly ScheduleValidity[] = []): boolean {
  if (schedule.status !== 'active' && validity.length === 0) return false;
  if (validity.length === 0) return schedule.status === 'active' && matchesDay(schedule, date);
  return matchesDay(schedule, date) && validity.some((period) => includesDate(period, date));
}

function includesDate(period: ScheduleValidity, date: string): boolean {
  return date >= period.from && (period.through === null || date <= period.through);
}

function includesIntake(period: ScheduleValidity, intake: Intake): boolean {
  return includesDate(period, intake.plannedDate) &&
    (period.fromInstant === undefined || intake.plannedAt >= period.fromInstant) &&
    (period.throughInstant === undefined || intake.plannedAt <= period.throughInstant);
}

export function createPendingIntake(
  schedule: IntakeSchedule,
  snapshot: IntakeSnapshot,
  plannedDate: string,
  plannedTime: string,
): Intake | null {
  const planned = plannedIntakeInstant(plannedDate, plannedTime);
  if (planned === null) return null;
  return {
    scheduleId: schedule.id,
    plannedDate,
    plannedTime,
    occurrenceSeq: 0,
    plannedAt: planned.toISOString(),
    actualAt: null,
    status: 'pending',
    intakeOrigin: 'scheduled',
    scheduleKindAtRecord: schedule.scheduleKind,
    ...snapshot,
  };
}

export function listScheduledIntakes(
  schedule: IntakeSchedule,
  snapshot: IntakeSnapshot,
  fromDate: string,
  throughDate: string,
  knownFrom: string,
  validity: readonly ScheduleValidity[] = [],
): Intake[] {
  if (schedule.scheduleKind === 'as_needed') return [];
  const from = [knownFrom, schedule.startDate].reduce((later, date) => date > later ? date : later, fromDate);
  const lastScheduleDate = schedule.frequency === 'once' ? schedule.startDate : schedule.endDate ?? throughDate;
  const lastVersionDate = validity.reduce((latest, period) => {
    const end = period.through ?? throughDate;
    return end > latest ? end : latest;
  }, validity.length === 0 ? throughDate : from);
  const through = [lastScheduleDate, lastVersionDate].reduce((earlier, date) => date < earlier ? date : earlier, throughDate);
  if (from > through) return [];
  const day = new Date(`${from}T00:00:00Z`);
  const result: Intake[] = [];
  while (day.toISOString().slice(0, 10) <= through) {
    const date = day.toISOString().slice(0, 10);
    if (isScheduleValidOn(date, schedule, validity)) {
      for (const time of [...schedule.times].sort()) {
        const intake = createPendingIntake(schedule, snapshot, date, time);
        if (intake !== null && (validity.length === 0 || validity.some((period) => includesIntake(period, intake)))) {
          result.push(intake);
        }
      }
    }
    day.setUTCDate(day.getUTCDate() + 1);
  }
  return result;
}

export function transitionIntake(intake: Intake, status: 'pending' | 'taken' | 'skipped', actualAt: Date | null): Intake {
  return { ...intake, status, actualAt: status === 'taken' ? actualAt?.toISOString() ?? null : null };
}

export function restoreScheduledIntake(
  intake: Intake,
  schedule: IntakeSchedule,
  snapshot: IntakeSnapshot,
  knownFrom: string,
  validity: readonly ScheduleValidity[],
): Intake | null {
  if (schedule.id !== intake.scheduleId || !schedule.times.includes(intake.plannedTime) ||
      intake.plannedDate < knownFrom || !isScheduleValidOn(intake.plannedDate, schedule, validity) ||
      (validity.length > 0 && !validity.some((period) => includesIntake(period, intake)))) return null;
  return transitionIntake({ ...intake, ...snapshot }, 'pending', null);
}

export function intakeStatusAt(intake: Intake, now: Date): IntakeStatus {
  return intake.status === 'pending' && new Date(intake.plannedAt) <= now ? 'unrecorded' : intake.status;
}
