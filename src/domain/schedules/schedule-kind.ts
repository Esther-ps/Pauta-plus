import type { ScheduleFrequency } from './schedule.js';

export type ScheduleKind = 'continuous' | 'temporary' | 'single_dose' | 'as_needed' | 'cyclic';

export type CyclePattern = Readonly<{
  type: 'on_off';
  onDays: number;
  offDays: number;
}>;

export function inferScheduleKindFromLegacy(frequency: ScheduleFrequency, endDate: string | null): ScheduleKind {
  if (frequency === 'once') return 'single_dose';
  if (endDate !== null) return 'temporary';
  return 'continuous';
}

export function isScheduleKind(value: string): value is ScheduleKind {
  return (
    value === 'continuous' ||
    value === 'temporary' ||
    value === 'single_dose' ||
    value === 'as_needed' ||
    value === 'cyclic'
  );
}

export function parseCyclePattern(raw: unknown): CyclePattern | null {
  if (raw === null || raw === undefined) return null;
  if (typeof raw !== 'object' || raw === null) return null;
  const record = raw as Record<string, unknown>;
  if (record.type !== 'on_off') return null;
  const onDays = record.onDays;
  const offDays = record.offDays;
  if (!Number.isInteger(onDays) || !Number.isInteger(offDays)) return null;
  if ((onDays as number) < 1 || (offDays as number) < 0) return null;
  if ((offDays as number) === 0 && (onDays as number) < 1) return null;
  return { type: 'on_off', onDays: onDays as number, offDays: offDays as number };
}

export function civilDaysSince(startDate: string, date: string): number {
  const start = new Date(`${startDate}T00:00:00Z`).getTime();
  const current = new Date(`${date}T00:00:00Z`).getTime();
  return Math.floor((current - start) / 86_400_000);
}

export function isCycleActiveOnDate(startDate: string, pattern: CyclePattern, date: string): boolean {
  if (date < startDate) return false;
  const dayIndex = civilDaysSince(startDate, date);
  if (dayIndex < 0) return false;
  const cycleLength = pattern.onDays + pattern.offDays;
  if (cycleLength === 0) return false;
  return dayIndex % cycleLength < pattern.onDays;
}

export function scheduleGeneratesIntakes(kind: ScheduleKind): boolean {
  return kind !== 'as_needed';
}

function utcWeekday(date: string): number {
  const [year, month, day] = date.split('-').map(Number);
  return new Date(Date.UTC(year, month - 1, day)).getUTCDay() || 7;
}

function addUtcDays(date: string, offset: number): string {
  const day = new Date(`${date}T00:00:00Z`);
  day.setUTCDate(day.getUTCDate() + offset);
  return day.toISOString().slice(0, 10);
}

function gcd(left: number, right: number): number {
  let a = left;
  let b = right;
  while (b !== 0) {
    const remainder = a % b;
    a = b;
    b = remainder;
  }
  return a;
}

function lcm(left: number, right: number): number {
  if (left === 0 || right === 0) return 0;
  return (left / gcd(left, right)) * right;
}

export function cyclicWeeklyHasActiveWeekday(
  startDate: string,
  pattern: CyclePattern,
  weekdays: readonly number[],
  endDate: string | null,
): boolean {
  const cycleLength = pattern.onDays + pattern.offDays;
  if (cycleLength === 0 || weekdays.length === 0) return false;
  const lastOffset =
    endDate === null
      ? lcm(cycleLength, 7) - 1
      : civilDaysSince(startDate, endDate);
  if (lastOffset < 0) return false;
  for (let offset = 0; offset <= lastOffset; offset += 1) {
    const date = addUtcDays(startDate, offset);
    if (endDate !== null && date > endDate) break;
    if (!isCycleActiveOnDate(startDate, pattern, date)) continue;
    if (weekdays.includes(utcWeekday(date))) return true;
  }
  return false;
}