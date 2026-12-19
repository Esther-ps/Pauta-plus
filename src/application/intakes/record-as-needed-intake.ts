import { intakeActualTimeInvalid, scheduleAsNeededInvalid, scheduleNotFound } from '../../domain/errors/catalog.js';
import { plannedIntakeInstant, type Intake } from '../../domain/intakes/intake.js';
import type { Result } from '../result.js';
import { findIntakeScheduleAtInstant } from './find-intake-schedule-at-instant.js';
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
    const actualAt = command.actualAt == null ? deps.clock() : new Date(command.actualAt);
    if (Number.isNaN(actualAt.getTime()) || actualAt > deps.clock()) {
      return { ok: false, ...intakeActualTimeInvalid() };
    }

    const record = await findIntakeScheduleAtInstant(deps.schedules, command.scheduleId, actualAt);
    if (record === undefined) {
      const known = await deps.schedules.findVersionsByScheduleId(command.scheduleId);
      return known.length === 0
        ? { ok: false, ...scheduleNotFound() }
        : { ok: false, ...scheduleAsNeededInvalid() };
    }
    const { schedule, snapshot } = record;
    if (schedule.scheduleKind !== 'as_needed' || schedule.status !== 'active') {
      return { ok: false, ...scheduleAsNeededInvalid() };
    }

    const plannedDate = localDate(actualAt);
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