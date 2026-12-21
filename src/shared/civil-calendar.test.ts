import { describe, expect, it } from 'vitest';
import { buildMonthGrid, compareIsoYmd, weekdayIndexMondayFirst } from './civil-calendar.js';

describe('civil-calendar', () => {
  it('orders ISO dates lexicographically by civil day', () => {
    expect(compareIsoYmd('2026-03-01', '2026-03-02')).toBeLessThan(0);
    expect(compareIsoYmd('2026-03-02', '2026-03-02')).toBe(0);
  });

  it('builds a Monday-first grid for March 2026', () => {
    const grid = buildMonthGrid({ year: 2026, month: 3 });
    expect(grid.filter(Boolean)).toHaveLength(31);
    expect(weekdayIndexMondayFirst('2026-03-01')).toBe(6);
    expect(grid[6]).toEqual({ iso: '2026-03-01', day: 1 });
  });
});