import { intakeDateInvalid, intakeRangeInvalid } from '../../domain/errors/catalog.js';
import type { Intake } from '../../domain/intakes/intake.js';
import type { Result } from '../result.js';
import { localDate, validCivilDate, withIntakeConsent, type IntakeDeps } from './intake-access.js';
import { ensureIntakesThrough } from './intake-generation.js';

export type IntakeHistoryQuery = Readonly<{ fromDate: string; throughDate: string; productId?: string }>;

export async function findIntakeHistory(deps: IntakeDeps, query: IntakeHistoryQuery): Promise<Result<Intake[]>> {
  if (!validCivilDate(query.fromDate) || !validCivilDate(query.throughDate)) return { ok: false, ...intakeDateInvalid() };
  if (query.fromDate > query.throughDate) return { ok: false, ...intakeRangeInvalid() };
  return withIntakeConsent(deps, async () => {
    const today = localDate(deps.clock());
    if (query.fromDate <= today) await ensureIntakesThrough(deps.intakes, deps.schedules, deps.consent, query.throughDate < today ? query.throughDate : today, query.fromDate);
    const rows = await deps.intakes.findHistory(query);
    return { ok: true, value: rows.sort((a, b) => b.plannedDate.localeCompare(a.plannedDate) || b.plannedTime.localeCompare(a.plannedTime)) };
  });
}
