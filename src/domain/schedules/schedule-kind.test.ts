import { describe, expect, it } from 'vitest';
import { cyclicWeeklyHasActiveWeekday } from './schedule-kind.js';

describe('cyclicWeeklyHasActiveWeekday', () => {
  const pattern = { type: 'on_off' as const, onDays: 2, offDays: 1 };

  it('detecta coincidencia entre días activos del ciclo y semana elegida', () => {
    expect(cyclicWeeklyHasActiveWeekday('2026-03-02', pattern, [1], null)).toBe(true);
  });

  it('rechaza semanas sin cruce con el ciclo en el periodo analizado', () => {
    expect(cyclicWeeklyHasActiveWeekday('2026-03-02', pattern, [7], '2026-03-04')).toBe(false);
  });

  it('acepta coincidencias en un ciclo posterior, no solo en el primero', () => {
    expect(cyclicWeeklyHasActiveWeekday('2026-03-02', pattern, [7], null)).toBe(true);
  });
});