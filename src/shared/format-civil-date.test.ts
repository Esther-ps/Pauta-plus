import { describe, expect, it } from 'vitest';
import {
  formatCivilDate,
  formatInstant,
  formatWeekdayCivilDate,
  parseDisplayCivilDate,
} from './format-civil-date.js';

describe('formatCivilDate', () => {
  it('formats a civil date as DD/MM/AA', () => {
    expect(formatCivilDate('2026-12-19')).toBe('19/12/26');
    expect(formatCivilDate('2000-01-01')).toBe('01/01/00');
  });

  it('returns the input when it is not a civil date', () => {
    expect(formatCivilDate('')).toBe('');
    expect(formatCivilDate('invalid')).toBe('invalid');
  });
});

describe('formatInstant', () => {
  it('formats date and time in local civil short form', () => {
    const formatted = formatInstant('2026-03-02T08:30:00.000Z');
    expect(formatted).toMatch(/^\d{2}\/\d{2}\/\d{2}, \d{2}:\d{2}$/);
  });

  it('returns invalid input unchanged', () => {
    expect(formatInstant('not-a-date')).toBe('not-a-date');
  });
});

describe('parseDisplayCivilDate', () => {
  it('acepta ISO y DD/MM/AA', () => {
    expect(parseDisplayCivilDate('2026-12-19')).toBe('2026-12-19');
    expect(parseDisplayCivilDate('19/12/26')).toBe('2026-12-19');
    expect(parseDisplayCivilDate(' 01/01/00 ')).toBe('2000-01-01');
  });

  it('rechaza fechas inválidas', () => {
    expect(parseDisplayCivilDate('')).toBeNull();
    expect(parseDisplayCivilDate('31/02/26')).toBeNull();
    expect(parseDisplayCivilDate('19-12-26')).toBeNull();
  });
});

describe('formatWeekdayCivilDate', () => {
  it('includes weekday and short date', () => {
    const formatted = formatWeekdayCivilDate('2026-12-19');
    expect(formatted).toContain('19/12/26');
    expect(formatted.toLowerCase()).toMatch(/lunes|martes|miércoles|jueves|viernes|sábado|domingo/);
  });
});