import type { IntakeSchedule } from '../../domain/intakes/intake.js';
import {
  inferScheduleKindFromLegacy,
  isScheduleKind,
  parseCyclePattern,
} from '../../domain/schedules/schedule-kind.js';
import type { ScheduleFrequency, ScheduleStatus, ScheduleWeekday } from '../../domain/schedules/schedule.js';

function isWeekday(value: unknown): value is ScheduleWeekday {
  return typeof value === 'number' && Number.isInteger(value) && value >= 1 && value <= 7;
}

export function parseStoredSchedule(value: unknown): IntakeSchedule {
  if (typeof value !== 'object' || value === null) {
    throw new Error('invalid schedule json');
  }
  const record = value as Record<string, unknown>;
  const { frequency, status } = record;
  if (frequency !== 'daily' && frequency !== 'weekly' && frequency !== 'once') {
    throw new Error('invalid schedule frequency');
  }
  if (status !== 'active' && status !== 'paused') {
    throw new Error('invalid schedule status');
  }
  const times = record.times;
  const weekdays = record.weekdays;
  if (!Array.isArray(times) || !times.every((time) => typeof time === 'string')) {
    throw new Error('invalid schedule times');
  }
  if (!Array.isArray(weekdays) || !weekdays.every(isWeekday)) {
    throw new Error('invalid schedule weekdays');
  }

  const startDate = record.startDate;
  const endDate = record.endDate;
  if (typeof startDate !== 'string') {
    throw new Error('invalid schedule start date');
  }
  const resolvedEnd =
    endDate === null || endDate === undefined || endDate === 'null'
      ? null
      : typeof endDate === 'string'
        ? endDate
        : null;

  const scheduleKind =
    typeof record.scheduleKind === 'string' && isScheduleKind(record.scheduleKind)
      ? record.scheduleKind
      : inferScheduleKindFromLegacy(frequency as ScheduleFrequency, resolvedEnd);

  let cyclePattern = parseCyclePattern(record.cyclePattern);
  if (scheduleKind === 'cyclic' && cyclePattern === null) {
    throw new Error('invalid schedule cycle');
  }
  if (scheduleKind !== 'cyclic') {
    cyclePattern = null;
  }

  return {
    id: String(record.id),
    productId: String(record.productId),
    doseAmount: String(record.doseAmount),
    doseUnit: String(record.doseUnit),
    scheduleKind,
    cyclePattern,
    times,
    frequency: frequency as ScheduleFrequency,
    weekdays: frequency === 'weekly' ? weekdays : [],
    startDate,
    endDate: resolvedEnd,
    status: status as ScheduleStatus,
  };
}