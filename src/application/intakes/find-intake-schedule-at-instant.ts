import type { IntakeScheduleRecord } from '../../domain/intakes/intake-repository.js';
import { isScheduleValidOn, type ScheduleValidity } from '../../domain/intakes/intake.js';
import type { IntakeScheduleSource } from '../../domain/intakes/intake-repository.js';
import { localDate } from './intake-access.js';

function includesInstant(period: ScheduleValidity, instantIso: string, civilDate: string): boolean {
  if (civilDate < period.from || (period.through !== null && civilDate > period.through)) return false;
  if (period.fromInstant !== undefined && instantIso < period.fromInstant) return false;
  if (period.throughInstant !== undefined && instantIso > period.throughInstant) return false;
  return true;
}

export async function findIntakeScheduleAtInstant(
  source: IntakeScheduleSource,
  scheduleId: string,
  at: Date,
): Promise<IntakeScheduleRecord | undefined> {
  const versions = await source.findVersionsByScheduleId(scheduleId);
  const instantIso = at.toISOString();
  const civilDate = localDate(at);
  let best: IntakeScheduleRecord | undefined;
  for (const record of versions) {
    if (!record.validity.some((period) => includesInstant(period, instantIso, civilDate))) continue;
    if (!isScheduleValidOn(civilDate, record.schedule, record.validity)) continue;
    if (best === undefined || record.knownFrom > best.knownFrom) best = record;
  }
  return best;
}