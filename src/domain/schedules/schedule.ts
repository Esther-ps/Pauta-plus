import {
  scheduleCycleInvalid,
  scheduleDoseInvalid,
  scheduleDoseUnitMissing,
  scheduleEndDateBeforeStart,
  scheduleEndDateInvalid,
  scheduleEndDateRequired,
  scheduleFrequencyInvalid,
  scheduleKindInvalid,
  scheduleStartDateInvalid,
  scheduleTimesInvalid,
  scheduleTimesRepeated,
  scheduleWeekdaysInvalid,
} from '../errors/catalog.js';
import type { DomainError } from '../errors/domain-error.js';
import {
  cyclicWeeklyHasActiveWeekday,
  inferScheduleKindFromLegacy,
  isScheduleKind,
  parseCyclePattern,
  type CyclePattern,
  type ScheduleKind,
} from './schedule-kind.js';

export type ScheduleFrequency = 'daily' | 'weekly' | 'once';
export type ScheduleStatus = 'active' | 'paused';
// Monday is 1 and Sunday is 7.
export type ScheduleWeekday = 1 | 2 | 3 | 4 | 5 | 6 | 7;

export type Schedule = Readonly<{
  id: string;
  productId: string;
  doseAmount: string;
  doseUnit: string;
  scheduleKind: ScheduleKind;
  cyclePattern: CyclePattern | null;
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
  scheduleKind?: string;
  cyclePattern?: CyclePattern | null;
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

function isValidTime(time: string): boolean {
  return /^([01]\d|2[0-3]):[0-5]\d$/.test(time);
}

function validatedFields(
  input: ScheduleFieldInput,
  existing: Schedule | null,
): Omit<Schedule, 'id' | 'status'> | DomainError {
  const doseAmount = input.doseAmount.trim();
  if (!/^(?:\d+(?:[.,]\d+)?|[.,]\d+)$/.test(doseAmount) || !/[1-9]/.test(doseAmount)) {
    return scheduleDoseInvalid();
  }
  const doseUnit = input.doseUnit.trim();
  if (doseUnit.length === 0) {
    return scheduleDoseUnitMissing();
  }

  const { frequency, startDate } = input;
  if (frequency !== 'daily' && frequency !== 'weekly' && frequency !== 'once') {
    return scheduleFrequencyInvalid();
  }

  if (!isCivilDate(startDate)) {
    return scheduleStartDateInvalid();
  }

  let scheduleKind: ScheduleKind;
  if (input.scheduleKind === undefined || input.scheduleKind === '') {
    scheduleKind = inferScheduleKindFromLegacy(frequency, input.endDate ?? null);
  } else if (!isScheduleKind(input.scheduleKind)) {
    return scheduleKindInvalid();
  } else {
    scheduleKind = input.scheduleKind;
  }

  if (scheduleKind === 'single_dose' && frequency !== 'once') {
    return scheduleFrequencyInvalid();
  }
  if (scheduleKind !== 'single_dose' && frequency === 'once') {
    return scheduleFrequencyInvalid();
  }

  let cyclePattern: CyclePattern | null = null;
  if (scheduleKind === 'cyclic') {
    const parsed = parseCyclePattern(input.cyclePattern);
    if (parsed === null || parsed.offDays < 1) {
      return scheduleCycleInvalid();
    }
    cyclePattern = parsed;
  } else if (input.cyclePattern != null) {
    return scheduleCycleInvalid();
  }

  const times = [...input.times];
  const legacyMultiTimeSingleDose =
    existing !== null &&
    existing.scheduleKind === 'single_dose' &&
    existing.times.length > 1;
  const legacyOnceMultiTimeOnCreate =
    existing === null &&
    scheduleKind === 'single_dose' &&
    frequency === 'once' &&
    times.length > 1 &&
    (input.scheduleKind === undefined || input.scheduleKind === '');

  if (scheduleKind === 'as_needed') {
    if (times.length > 0 && times.some((time) => !isValidTime(time))) {
      return scheduleTimesInvalid();
    }
    if (times.length > 0 && new Set(times).size !== times.length) {
      return scheduleTimesRepeated();
    }
  } else {
    if (times.length === 0 || times.some((time) => !isValidTime(time))) {
      return scheduleTimesInvalid();
    }
    if (new Set(times).size !== times.length) {
      return scheduleTimesRepeated();
    }
    if (
      scheduleKind === 'single_dose' &&
      !legacyMultiTimeSingleDose &&
      !legacyOnceMultiTimeOnCreate &&
      times.length !== 1
    ) {
      return scheduleTimesInvalid();
    }
  }

  const weekdays =
    frequency === 'weekly' ? [...(input.weekdays ?? [])] : [];
  if (
    !weekdays.every(isWeekday) ||
    (frequency === 'weekly' && (weekdays.length === 0 || new Set(weekdays).size !== weekdays.length))
  ) {
    return scheduleWeekdaysInvalid();
  }
  let endDate: string | null;
  if (scheduleKind === 'single_dose') {
    endDate = null;
  } else if (scheduleKind === 'continuous') {
    endDate = input.endDate ?? null;
    if (endDate !== null && existing === null) {
      return scheduleEndDateInvalid();
    }
  } else if (scheduleKind === 'temporary') {
    endDate = input.endDate ?? null;
    if (endDate === null || endDate === '') {
      return scheduleEndDateRequired();
    }
  } else {
    endDate = input.endDate ?? null;
  }

  if (endDate !== null) {
    if (!isCivilDate(endDate)) {
      return scheduleEndDateInvalid();
    }
    if (endDate < startDate) {
      return scheduleEndDateBeforeStart();
    }
  }

  if (
    scheduleKind === 'cyclic' &&
    frequency === 'weekly' &&
    cyclePattern !== null &&
    !cyclicWeeklyHasActiveWeekday(startDate, cyclePattern, weekdays, endDate)
  ) {
    return scheduleCycleInvalid();
  }

  const resolvedFrequency: ScheduleFrequency =
    scheduleKind === 'single_dose'
      ? 'once'
      : scheduleKind === 'as_needed'
        ? 'daily'
        : (frequency as ScheduleFrequency);

  return {
    productId: input.productId,
    doseAmount,
    doseUnit,
    scheduleKind,
    cyclePattern,
    times: scheduleKind === 'as_needed' ? [] : times,
    frequency: resolvedFrequency,
    weekdays: resolvedFrequency === 'weekly' ? weekdays : [],
    startDate,
    endDate,
  };
}

export function createSchedule(id: string, input: ScheduleFieldInput): Schedule | DomainError {
  const fields = validatedFields(input, null);
  if ('kind' in fields) {
    return fields;
  }
  return { id, ...fields, status: 'active' };
}

export function editScheduleFields(
  existing: Schedule,
  input: ScheduleFieldInput,
): Schedule | DomainError {
  const fields = validatedFields(input, existing);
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