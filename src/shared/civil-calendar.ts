const CIVIL_DATE = /^(\d{4})-(\d{2})-(\d{2})$/;

export type CivilMonthParts = { year: number; month: number };

export function parseIsoYmd(isoYmd: string): { year: number; month: number; day: number } | null {
  const match = CIVIL_DATE.exec(isoYmd);
  if (!match) return null;
  return {
    year: Number.parseInt(match[1], 10),
    month: Number.parseInt(match[2], 10),
    day: Number.parseInt(match[3], 10),
  };
}

export function toIsoYmd(year: number, month: number, day: number): string {
  return `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

export function compareIsoYmd(a: string, b: string): number {
  return a.localeCompare(b);
}

/** Monday = 0 … Sunday = 6 */
export function weekdayIndexMondayFirst(isoYmd: string): number {
  const anchor = new Date(`${isoYmd}T12:00:00`);
  const js = anchor.getDay();
  return js === 0 ? 6 : js - 1;
}

export function daysInMonth(year: number, month: number): number {
  return new Date(year, month, 0).getDate();
}

export function addMonths({ year, month }: CivilMonthParts, delta: number): CivilMonthParts {
  const index = year * 12 + (month - 1) + delta;
  return { year: Math.floor(index / 12), month: (index % 12) + 1 };
}

export function monthAnchorIso({ year, month }: CivilMonthParts): string {
  return toIsoYmd(year, month, 1);
}

export function monthLabelEs({ year, month }: CivilMonthParts): string {
  const anchor = new Date(year, month - 1, 1, 12, 0, 0, 0);
  return new Intl.DateTimeFormat('es-ES', { month: 'long', year: 'numeric' }).format(anchor);
}

export function buildMonthGrid(anchor: CivilMonthParts): Array<{ iso: string; day: number } | null> {
  const firstIso = monthAnchorIso(anchor);
  const leading = weekdayIndexMondayFirst(firstIso);
  const totalDays = daysInMonth(anchor.year, anchor.month);
  const cells: Array<{ iso: string; day: number } | null> = [];
  for (let i = 0; i < leading; i += 1) {
    cells.push(null);
  }
  for (let day = 1; day <= totalDays; day += 1) {
    cells.push({ iso: toIsoYmd(anchor.year, anchor.month, day), day });
  }
  while (cells.length % 7 !== 0) {
    cells.push(null);
  }
  return cells;
}