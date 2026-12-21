import { describe, expect, it } from 'vitest';
import {
  formatCivilDate,
  formatInstant,
  formatWeekdayCivilDate,
  parseDisplayCivilDate,
  parseDisplayCivilDateTime,
  validCivilDateTimeFromDisplay,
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

describe('parseDisplayCivilDateTime', () => {
  it('parses DD/MM/AA, HH:mm in local time', () => {
    const iso = parseDisplayCivilDateTime('19/12/26, 14:30');
    expect(iso).not.toBeNull();
    const date = new Date(iso!);
    expect(date.getDate()).toBe(19);
    expect(date.getMonth()).toBe(11);
    expect(date.getHours()).toBe(14);
    expect(date.getMinutes()).toBe(30);
  });

  it('rejects invalid values and future instants', () => {
    expect(parseDisplayCivilDateTime('')).toBeNull();
    expect(parseDisplayCivilDateTime('31/02/26, 10:00')).toBeNull();
    const now = new Date(2026, 11, 19, 12, 0, 0, 0);
    expect(validCivilDateTimeFromDisplay('19/12/26, 12:01', now)).toBeNull();
    expect(validCivilDateTimeFromDisplay('19/12/26, 11:30', now)?.getMinutes()).toBe(30);
  });
});

describe('formatWeekdayCivilDate', () => {
  it('includes weekday and short date', () => {
    const formatted = formatWeekdayCivilDate('2026-12-19');
    expect(formatted).toContain('19/12/26');
    expect(formatted.toLowerCase()).toMatch(/lunes|martes|miércoles|jueves|viernes|sábado|domingo/);
  });
});