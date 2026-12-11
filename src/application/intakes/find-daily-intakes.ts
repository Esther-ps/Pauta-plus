import { intakeDateInvalid } from '../../domain/errors/catalog.js';
import type { Intake } from '../../domain/intakes/intake.js';
import type { Result } from '../result.js';
import { localDate, validCivilDate, withIntakeConsent, type IntakeDeps } from './intake-access.js';
import { ensureIntakesThrough } from './intake-generation.js';

export async function findDailyIntakes(deps: IntakeDeps, date = localDate(deps.clock())): Promise<Result<Intake[]>> {
  if (!validCivilDate(date)) return { ok: false, ...intakeDateInvalid() };
  return withIntakeConsent(deps, async () => {
    const now = deps.clock();
    if (date <= localDate(now)) await ensureIntakesThrough(deps.intakes, deps.schedules, deps.consent, date, date);
    const rows = await deps.intakes.findByDate(date);
    return { ok: true, value: rows.sort((a, b) => a.plannedTime.localeCompare(b.plannedTime) || a.scheduleId.localeCompare(b.scheduleId)) };
  });
}
