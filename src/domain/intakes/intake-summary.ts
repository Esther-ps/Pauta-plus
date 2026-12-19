import { intakeStatusAt, type Intake } from './intake.js';

export type IntakeSummary = Readonly<{
  fromDate: string;
  throughDate: string;
  taken: number;
  skipped: number;
  pending: number;
  unrecorded: number;
  evaluable: number;
  completionPercent: number | null;
}>;

export type SummaryPeriod = 'day' | 'week' | 'month';

export function summaryDateRange(date: string, period: SummaryPeriod): { fromDate: string; throughDate: string } {
  const day = new Date(`${date}T00:00:00Z`);
  if (period === 'day') return { fromDate: date, throughDate: date };
  if (period === 'week') {
    const offset = (day.getUTCDay() + 6) % 7;
    day.setUTCDate(day.getUTCDate() - offset);
    const fromDate = day.toISOString().slice(0, 10);
    day.setUTCDate(day.getUTCDate() + 6);
    return { fromDate, throughDate: day.toISOString().slice(0, 10) };
  }
  const year = day.getUTCFullYear();
  const month = day.getUTCMonth();
  return { fromDate: `${year}-${String(month + 1).padStart(2, '0')}-01`, throughDate: new Date(Date.UTC(year, month + 1, 0)).toISOString().slice(0, 10) };
}

export function summarizeIntakes(
  intakes: readonly Intake[],
  fromDate: string,
  throughDate: string,
  now: Date,
): IntakeSummary {
  let taken = 0; let skipped = 0; let pending = 0; let unrecorded = 0;
  for (const intake of intakes) {
    if (intake.plannedDate < fromDate || intake.plannedDate > throughDate) continue;
    if (intake.intakeOrigin === 'as_needed' || intake.scheduleKindAtRecord === 'as_needed') continue;
    const status = intakeStatusAt(intake, now);
    if (status === 'taken') taken += 1;
    else if (status === 'skipped') skipped += 1;
    else {
      pending += 1;
      if (status === 'unrecorded') unrecorded += 1;
    }
  }
  const evaluable = taken + skipped + unrecorded;
  return { fromDate, throughDate, taken, skipped, pending, unrecorded, evaluable, completionPercent: evaluable === 0 ? null : Math.round((taken / evaluable) * 100) };
}

/** Tomas planificadas en el intervalo (realizadas + omitidas + pendientes, sin contar dos veces las vencidas sin registrar). */
export function intakeSummaryPlannedCount(summary: IntakeSummary): number {
  return summary.taken + summary.skipped + summary.pending;
}
