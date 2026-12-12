import { intakeDateInvalid } from '../../domain/errors/catalog.js';
import type { Intake } from '../../domain/intakes/intake.js';
import { isPostponementActive } from '../../domain/notifications/reminder-postponement.js';
import type { Result } from '../result.js';
import { localDate, validCivilDate, withIntakeConsent, type IntakeDeps } from './intake-access.js';
import { ensureIntakesThrough } from './intake-generation.js';

export type DailyIntakeRow = Intake & Readonly<{
  postponedUntil: string | null;
}>;

export async function findDailyIntakes(
  deps: IntakeDeps,
  date = localDate(deps.clock()),
): Promise<Result<DailyIntakeRow[]>> {
  if (!validCivilDate(date)) return { ok: false, ...intakeDateInvalid() };
  return withIntakeConsent(deps, async () => {
    const now = deps.clock();
    if (date <= localDate(now)) await ensureIntakesThrough(deps.intakes, deps.schedules, deps.consent, date, date);
    const rows = await deps.intakes.findByDate(date);
    const enriched = await Promise.all(rows.map(async (intake) => {
      let postponedUntil: string | null = null;
      if (intake.status === 'pending' && deps.postponements) {
        const postponement = await deps.postponements.findByOccurrence(intake);
        if (postponement && isPostponementActive(postponement, now)) {
          postponedUntil = postponement.postponedUntil;
        }
      }
      return { ...intake, postponedUntil };
    }));
    return {
      ok: true,
      value: enriched.sort(
        (a, b) => a.plannedTime.localeCompare(b.plannedTime) || a.scheduleId.localeCompare(b.scheduleId),
      ),
    };
  });
}
