import { intakeDateInvalid } from '../../domain/errors/catalog.js';
import { summaryDateRange, summarizeIntakes, type SummaryPeriod } from '../../domain/intakes/intake-summary.js';
import type { Result } from '../result.js';
import { localDate, validCivilDate, withIntakeConsent, type IntakeDeps } from './intake-access.js';
import { ensureIntakesThrough } from './intake-generation.js';

export async function findIntakeSummary(deps: IntakeDeps, date: string, period: SummaryPeriod): Promise<Result<ReturnType<typeof summarizeIntakes>>> {
  if (!validCivilDate(date)) return { ok: false, ...intakeDateInvalid() };
  return withIntakeConsent(deps, async () => {
    const range = summaryDateRange(date, period);
    const today = localDate(deps.clock());
    if (range.fromDate <= today) await ensureIntakesThrough(deps.intakes, deps.schedules, deps.consent, range.throughDate < today ? range.throughDate : today, range.fromDate);
    const rows = await deps.intakes.findHistory(range);
    return { ok: true, value: summarizeIntakes(rows, range.fromDate, range.throughDate, deps.clock()) };
  });
}
