import {
  scheduleDoseInvalid,
  scheduleDoseUnitMissing,
  scheduleEndDateBeforeStart,
  scheduleEndDateInvalid,
  scheduleFrequencyInvalid,
  scheduleStartDateInvalid,
  scheduleTimesInvalid,
  scheduleTimesRepeated,
  scheduleWeekdaysInvalid,
} from '../errors/catalog.js';
import type { DomainError } from '../errors/domain-error.js';

export type ScheduleFrequency = 'daily' | 'weekly' | 'once';
export type ScheduleStatus = 'active' | 'paused';
// Monday is 1 and Sunday is 7.
export type ScheduleWeekday = 1 | 2 | 3 | 4 | 5 | 6 | 7;

export type Schedule = Readonly<{
  id: string;
  productId: string;
  doseAmount: string;
  doseUnit: string;
  times: readonly string[];
  frequency: ScheduleFrequency;
  weekdays: readonly ScheduleWeekday[];
  startDate: string;
  endDate: string | null;
  status: ScheduleStatus;
}>;

export type ScheduleFieldInput = Readonly<{
  productId: string;
  doseAmount: string;
  doseUnit: string;
  times: readonly string[];
  frequency: string;
  weekdays?: readonly number[];
  startDate: string;
  endDate?: string | null;
}>;

function isCivilDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }
  const [year, month, day] = value.split('-').map(Number);
  if (year < 1 || month < 1 || month > 12 || day < 1) {
    return false;
  }
  const leapYear = year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
  const daysPerMonth = [31, leapYear ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  return day <= daysPerMonth[month - 1];
}

function isWeekday(value: number): value is ScheduleWeekday {
  return Number.isInteger(value) && value >= 1 && value <= 7;
}

function validatedFields(
  input: ScheduleFieldInput,
): Omit<Schedule, 'id' | 'status'> | DomainError {
  const doseAmount = input.doseAmount.trim();
  if (!/^(?:\d+(?:[.,]\d+)?|[.,]\d+)$/.test(doseAmount) || !/[1-9]/.test(doseAmount)) {
    return scheduleDoseInvalid();
  }
  const doseUnit = input.doseUnit.trim();
  if (doseUnit.length === 0) {
    return scheduleDoseUnitMissing();
  }

  const times = [...input.times];
  if (times.length === 0 || times.some((time) => !/^([01]\d|2[0-3]):[0-5]\d$/.test(time))) {
    return scheduleTimesInvalid();
  }
  if (new Set(times).size !== times.length) {
    return scheduleTimesRepeated();
  }

  const { frequency, startDate } = input;
  if (frequency !== 'daily' && frequency !== 'weekly' && frequency !== 'once') {
    return scheduleFrequencyInvalid();
  }

  const weekdays = frequency === 'weekly' ? [...(input.weekdays ?? [])] : [];
  if (
    !weekdays.every(isWeekday) ||
    (frequency === 'weekly' && (weekdays.length === 0 || new Set(weekdays).size !== weekdays.length))
  ) {
    return scheduleWeekdaysInvalid();
  }

  if (!isCivilDate(startDate)) {
    return scheduleStartDateInvalid();
  }
  const endDate = frequency === 'once' ? null : (input.endDate ?? null);
  if (endDate !== null) {
    if (!isCivilDate(endDate)) {
      return scheduleEndDateInvalid();
    }
    if (endDate < startDate) {
      return scheduleEndDateBeforeStart();
    }
  }

  return {
    productId: input.productId,
    doseAmount,
    doseUnit,
    times,
    frequency,
    weekdays,
    startDate,
    endDate,
  };
}

export function createSchedule(id: string, input: ScheduleFieldInput): Schedule | DomainError {
  const fields = validatedFields(input);
  if ('kind' in fields) {
    return fields;
  }
  return { id, ...fields, status: 'active' };
}

export function editScheduleFields(
  existing: Schedule,
  input: ScheduleFieldInput,
): Schedule | DomainError {
  const fields = validatedFields(input);
  if ('kind' in fields) {
    return fields;
  }
  return { id: existing.id, ...fields, status: existing.status };
}

export function pauseSchedule(existing: Schedule): Schedule {
  return existing.status === 'paused' ? existing : { ...existing, status: 'paused' };
}

export function resumeSchedule(existing: Schedule): Schedule {
  return existing.status === 'active' ? existing : { ...existing, status: 'active' };
}
