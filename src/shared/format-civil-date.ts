const CIVIL_DATE = /^(\d{4})-(\d{2})-(\d{2})$/;
const DISPLAY_CIVIL_DATE = /^(\d{1,2})\/(\d{1,2})\/(\d{2})$/;

function twoDigitYear(fullYear: number): string {
  return String(fullYear % 100).padStart(2, '0');
}

function isValidCivilParts(year: number, month: number, day: number): boolean {
  if (!Number.isInteger(year) || year < 1 || month < 1 || month > 12 || day < 1) {
    return false;
  }
  const leapYear = year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
  const daysPerMonth = [31, leapYear ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  return day <= daysPerMonth[month - 1];
}

function toIsoYmd(year: number, month: number, day: number): string {
  return `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

/** Parses `YYYY-MM-DD` or display `DD/MM/AA` into civil `YYYY-MM-DD`. */
export function parseDisplayCivilDate(input: string): string | null {
  const trimmed = input.trim();
  const iso = CIVIL_DATE.exec(trimmed);
  if (iso) {
    const year = Number.parseInt(iso[1], 10);
    const month = Number.parseInt(iso[2], 10);
    const day = Number.parseInt(iso[3], 10);
    return isValidCivilParts(year, month, day) ? trimmed : null;
  }
  const display = DISPLAY_CIVIL_DATE.exec(trimmed);
  if (!display) return null;
  const day = Number.parseInt(display[1], 10);
  const month = Number.parseInt(display[2], 10);
  const year = 2000 + Number.parseInt(display[3], 10);
  if (!isValidCivilParts(year, month, day)) return null;
  return toIsoYmd(year, month, day);
}

/** Civil date `YYYY-MM-DD` → `DD/MM/AA` for display. */
export function formatCivilDate(isoYmd: string): string {
  const match = CIVIL_DATE.exec(isoYmd);
  if (!match) return isoYmd;
  const [, year, month, day] = match;
  return `${day}/${month}/${twoDigitYear(Number.parseInt(year, 10))}`;
}

/** ISO instant → `DD/MM/AA, HH:mm` in local time. */
export function formatInstant(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  const day = String(date.getDate()).padStart(2, '0');
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const year = twoDigitYear(date.getFullYear());
  const hours = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');
  return `${day}/${month}/${year}, ${hours}:${minutes}`;
}

/** Weekday name (es-ES) + civil short date for panel headings. */
export function formatWeekdayCivilDate(isoYmd: string): string {
  const match = CIVIL_DATE.exec(isoYmd);
  if (!match) return isoYmd;
  const anchor = new Date(`${isoYmd}T12:00:00`);
  if (Number.isNaN(anchor.getTime())) return isoYmd;
  const weekday = new Intl.DateTimeFormat('es-ES', { weekday: 'long' }).format(anchor);
  return `${weekday} ${formatCivilDate(isoYmd)}`;
}