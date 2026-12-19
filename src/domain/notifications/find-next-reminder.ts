import {
  inferScheduleKindFromLegacy,
  isCycleActiveOnDate,
  type CyclePattern,
  type ScheduleKind,
} from '../schedules/schedule-kind.js';
import type { Schedule, ScheduleWeekday } from '../schedules/schedule.js';

export type ReminderCalendar = Pick<
  Schedule,
  | 'status'
  | 'startDate'
  | 'endDate'
  | 'frequency'
  | 'weekdays'
  | 'times'
  | 'scheduleKind'
  | 'cyclePattern'
>;

function resolvedKind(schedule: ReminderCalendar): ScheduleKind {
  return schedule.scheduleKind ?? inferScheduleKindFromLegacy(schedule.frequency, schedule.endDate);
}

function dateParts(date: string): [number, number, number] {
  return date.split('-').map(Number) as [number, number, number];
}

function matchesReminderDay(schedule: ReminderCalendar, date: string): boolean {
  if (date < schedule.startDate) return false;
  if (schedule.frequency === 'once' && date !== schedule.startDate) return false;
  if (schedule.endDate !== null && date > schedule.endDate) return false;
  const kind = resolvedKind(schedule);
  if (kind === 'cyclic' && schedule.cyclePattern !== null) {
    if (!isCycleActiveOnDate(schedule.startDate, schedule.cyclePattern, date)) return false;
  }
  if (schedule.frequency !== 'weekly') return true;
  const [year, month, day] = dateParts(date);
  const weekday = (new Date(Date.UTC(year, month - 1, day)).getUTCDay() || 7) as ScheduleWeekday;
  return schedule.weekdays.includes(weekday);
}

export type ReminderSearchBounds = Readonly<{ validThroughInstant?: string | null }>;

export function findNextReminder(
  schedule: ReminderCalendar,
  after: Date,
  time?: string,
  bounds?: ReminderSearchBounds,
): Date | null {
  if (schedule.status !== 'active' || resolvedKind(schedule) === 'as_needed') {
    return null;
  }
  const today = [
    String(after.getFullYear()).padStart(4, '0'),
    String(after.getMonth() + 1).padStart(2, '0'),
    String(after.getDate()).padStart(2, '0'),
  ].join('-');
  const start = today > schedule.startDate ? today : schedule.startDate;
  const end = schedule.frequency === 'once' ? schedule.startDate : schedule.endDate;
  const day = new Date(`${start}T00:00:00Z`);
  const times = time === undefined ? [...schedule.times].sort() : [time];

  while (day.getUTCFullYear() <= 9999) {
    const civilDate = day.toISOString().slice(0, 10);
    if (end !== null && civilDate > end) {
      return null;
    }

    if (matchesReminderDay(schedule, civilDate)) {
      for (const localTime of times) {
        const occurrence = new Date(`${civilDate}T${localTime}:00`);
        const [hour, minute] = localTime.split(':').map(Number);
        const throughInstant = bounds?.validThroughInstant;
        if (
          throughInstant !== undefined &&
          throughInstant !== null &&
          occurrence.toISOString() > throughInstant
        ) {
          continue;
        }
        if (
          occurrence > after &&
          occurrence.getHours() === hour &&
          occurrence.getMinutes() === minute &&
          occurrence.getDate() === day.getUTCDate()
        ) {
          return occurrence;
        }
      }
    }
    day.setUTCDate(day.getUTCDate() + 1);
  }
  return null;
}

export function reminderCyclePatternsEqual(
  left: CyclePattern | null,
  right: CyclePattern | null,
): boolean {
  if (left === null && right === null) return true;
  if (left === null || right === null) return false;
  return left.type === right.type && left.onDays === right.onDays && left.offDays === right.offDays;
}