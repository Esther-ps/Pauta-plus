import { intakeActualTimeInvalid, intakeNotFound, intakeStatusInvalid } from '../../domain/errors/catalog.js';
import { restoreScheduledIntake, transitionIntake, type Intake, type IntakeOccurrenceKey } from '../../domain/intakes/intake.js';
import type { Result } from '../result.js';
import { withIntakeConsent, type IntakeDeps } from './intake-access.js';

export type IntakeChange = IntakeOccurrenceKey & Readonly<{ status: 'pending' | 'taken' | 'skipped'; actualAt?: string | null }>;

async function restorePendingIntake(deps: IntakeDeps, existing: Intake, grantedAt: string): Promise<Result<Intake | null>> {
  if (new Date(existing.plannedAt).getTime() >= new Date(grantedAt).getTime()) {
    const versions = await deps.schedules.findVersionsByScheduleId(existing.scheduleId);
    for (const { schedule, snapshot, knownFrom, validity } of versions) {
      const scheduled = restoreScheduledIntake(existing, schedule, snapshot, knownFrom, validity);
      if (scheduled !== null) {
        await deps.intakes.save(scheduled);
        return { ok: true, value: scheduled };
      }
    }
  }
  await deps.intakes.deleteByKey(existing);
  return { ok: true, value: null };
}

function changeIntake(deps: IntakeDeps, input: IntakeChange, recordOnly: true): Promise<Result<Intake>>;
function changeIntake(deps: IntakeDeps, input: IntakeChange, recordOnly: false): Promise<Result<Intake | null>>;
async function changeIntake(deps: IntakeDeps, input: IntakeChange, recordOnly: boolean): Promise<Result<Intake | null>> {
  if (input.status !== 'pending' && input.status !== 'taken' && input.status !== 'skipped') return { ok: false, ...intakeStatusInvalid() };
  if (recordOnly && input.status === 'pending') return { ok: false, ...intakeStatusInvalid() };
  return withIntakeConsent<Intake | null>(deps, async (consent) => {
    const existing = await deps.intakes.findByKey(input);
    if (existing === null) return { ok: false, ...intakeNotFound() };
    if (recordOnly && existing.status !== 'pending') return { ok: true, value: existing };
    let actualAt: Date | null = null;
    if (input.status === 'taken') {
      actualAt = input.actualAt == null ? deps.clock() : new Date(input.actualAt);
      if (Number.isNaN(actualAt.getTime()) || actualAt > deps.clock()) return { ok: false, ...intakeActualTimeInvalid() };
    } else if (input.actualAt != null) return { ok: false, ...intakeActualTimeInvalid() };
    if (input.status === 'pending') return restorePendingIntake(deps, existing, consent.grantedAt);
    const updated = transitionIntake(existing, input.status, actualAt);
    await deps.intakes.save(updated);
    if (deps.postponements) {
      await deps.postponements.deleteByOccurrence(updated);
    }
    return { ok: true, value: updated };
  });
}

export function recordIntake(deps: IntakeDeps, input: IntakeChange): Promise<Result<Intake>> {
  return changeIntake(deps, input, true);
}

export function correctIntake(deps: IntakeDeps, input: IntakeChange): Promise<Result<Intake | null>> {
  return changeIntake(deps, input, false);
}
