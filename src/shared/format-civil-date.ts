const CIVIL_DATE = /^(\d{4})-(\d{2})-(\d{2})$/;

function twoDigitYear(fullYear: number): string {
  return String(fullYear % 100).padStart(2, '0');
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