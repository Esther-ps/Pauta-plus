import { describe, expect, it } from 'vitest';
import { inferScheduleKindFromLegacy, isCycleActiveOnDate } from './schedule-kind.js';

describe('schedule-kind', () => {
  it('infers kinds from legacy frequency and end date', () => {
    expect(inferScheduleKindFromLegacy('once', null)).toBe('single_dose');
    expect(inferScheduleKindFromLegacy('daily', '2026-12-31')).toBe('temporary');
    expect(inferScheduleKindFromLegacy('weekly', null)).toBe('continuous');
  });

  it('marks active and rest days in an on/off cycle', () => {
    const pattern = { type: 'on_off' as const, onDays: 2, offDays: 1 };
    expect(isCycleActiveOnDate('2026-03-01', pattern, '2026-02-28')).toBe(false);
    expect(isCycleActiveOnDate('2026-03-01', pattern, '2026-03-01')).toBe(true);
    expect(isCycleActiveOnDate('2026-03-01', pattern, '2026-03-02')).toBe(true);
    expect(isCycleActiveOnDate('2026-03-01', pattern, '2026-03-03')).toBe(false);
    expect(isCycleActiveOnDate('2026-03-01', pattern, '2026-03-04')).toBe(true);
  });
});