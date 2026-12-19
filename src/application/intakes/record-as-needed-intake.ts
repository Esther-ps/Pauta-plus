import { intakeActualTimeInvalid, scheduleAsNeededInvalid, scheduleNotFound } from '../../domain/errors/catalog.js';
import { isScheduleValidOn, plannedIntakeInstant, type Intake } from '../../domain/intakes/intake.js';
import type { Result } from '../result.js';
import { localDate, withIntakeConsent, type IntakeDeps } from './intake-access.js';

export type RecordAsNeededIntakeCommand = Readonly<{
  scheduleId: string;
  actualAt?: string;
}>;

function formatTime24(date: Date): string {
  return `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
}

function nextOccurrenceSeq(existing: readonly Intake[], scheduleId: string, plannedDate: string, plannedTime: string): number {
  let max = -1;
  for (const intake of existing) {
    if (intake.scheduleId === scheduleId && intake.plannedDate === plannedDate && intake.plannedTime === plannedTime) {
      if (intake.occurrenceSeq > max) max = intake.occurrenceSeq;
    }
  }
  return max + 1;
}

export async function recordAsNeededIntake(
  deps: IntakeDeps,
  command: RecordAsNeededIntakeCommand,
): Promise<Result<Intake>> {
  return withIntakeConsent(deps, async () => {
    const records = await deps.schedules.findAll();
    const record = records.find(({ schedule }) => schedule.id === command.scheduleId);
    if (record === undefined) {
      return { ok: false, ...scheduleNotFound() };
    }
    const { schedule, snapshot, validity } = record;
    if (schedule.scheduleKind !== 'as_needed' || schedule.status !== 'active') {
      return { ok: false, ...scheduleAsNeededInvalid() };
    }

    const actualAt = command.actualAt == null ? deps.clock() : new Date(command.actualAt);
    if (Number.isNaN(actualAt.getTime()) || actualAt > deps.clock()) {
      return { ok: false, ...intakeActualTimeInvalid() };
    }

    const plannedDate = localDate(actualAt);
    if (!isScheduleValidOn(plannedDate, schedule, validity)) {
      return { ok: false, ...scheduleAsNeededInvalid() };
    }
    const plannedTime = formatTime24(actualAt);
    const planned = plannedIntakeInstant(plannedDate, plannedTime) ?? actualAt;
    const dayIntakes = await deps.intakes.findByDate(plannedDate);
    const occurrenceSeq = nextOccurrenceSeq(dayIntakes, schedule.id, plannedDate, plannedTime);

    const intake: Intake = {
      scheduleId: schedule.id,
      plannedDate,
      plannedTime,
      occurrenceSeq,
      plannedAt: planned.toISOString(),
      actualAt: actualAt.toISOString(),
      status: 'taken',
      intakeOrigin: 'as_needed',
      scheduleKindAtRecord: 'as_needed',
      productId: snapshot.productId,
      productName: snapshot.productName,
      doseAmount: schedule.doseAmount,
      doseUnit: schedule.doseUnit,
    };

    await deps.intakes.save(intake);
    return { ok: true, value: intake };
  });
}