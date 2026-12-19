import process from 'node:process';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { findNextReminder } from './find-next-reminder.js';

const daily = {
  status: 'active',
  scheduleKind: 'temporary',
  cyclePattern: null,
  frequency: 'daily',
  startDate: '2026-12-10',
  endDate: '2026-12-12',
  times: ['15:00', '09:00'],
  weekdays: [],
} satisfies Parameters<typeof findNextReminder>[0];

const previousTimezone = process.env.TZ;

beforeAll(() => {
  process.env.TZ = 'Europe/Madrid';
});

afterAll(() => {
  if (previousTimezone === undefined) {
    delete process.env.TZ;
  } else {
    process.env.TZ = previousTimezone;
  }
});

describe('findNextReminder', () => {
  it('incluye el inicio y el fin, ordena los horarios y exige una fecha futura', () => {
    expect(findNextReminder(daily, new Date('2026-12-09T22:00:00Z')))
      .toEqual(new Date('2026-12-10T08:00:00Z'));
    expect(findNextReminder(daily, new Date('2026-12-10T08:00:00Z')))
      .toEqual(new Date('2026-12-10T14:00:00Z'));
    expect(findNextReminder(daily, new Date('2026-12-12T08:00:00Z'), '15:00'))
      .toEqual(new Date('2026-12-12T14:00:00Z'));
    expect(findNextReminder(daily, new Date('2026-12-12T14:00:00Z'))).toBeNull();
  });

  it('limita la pauta puntual al día de inicio y conserva todos sus horarios', () => {
    const once = { ...daily, frequency: 'once', endDate: null } as const;

    expect(findNextReminder(once, new Date('2026-12-09T22:00:00Z')))
      .toEqual(new Date('2026-12-10T08:00:00Z'));
    expect(findNextReminder(once, new Date('2026-12-10T08:00:00Z')))
      .toEqual(new Date('2026-12-10T14:00:00Z'));
    expect(findNextReminder(once, new Date('2026-12-10T14:00:00Z'))).toBeNull();
  });

  it('usa los días ISO de la semana y respeta el fin de una pauta semanal', () => {
    const weekly: Parameters<typeof findNextReminder>[0] = {
      ...daily,
      frequency: 'weekly',
      endDate: '2026-12-14',
      weekdays: [1, 7],
    };

    expect(findNextReminder(weekly, new Date('2026-12-10T00:00:00Z'), '09:00'))
      .toEqual(new Date('2026-12-13T08:00:00Z'));
    expect(findNextReminder(weekly, new Date('2026-12-13T08:00:00Z'), '09:00'))
      .toEqual(new Date('2026-12-14T08:00:00Z'));
    expect(findNextReminder(weekly, new Date('2026-12-14T08:00:00Z'), '09:00')).toBeNull();
  });

  it('encuentra el siguiente horario de una pauta indefinida aunque hayan pasado años', () => {
    expect(findNextReminder({ ...daily, endDate: null }, new Date('2031-12-10T20:00:00Z')))
      .toEqual(new Date('2031-12-11T08:00:00Z'));
  });

  it('omite una hora inexistente al entrar en el horario de verano', () => {
    const spring = { ...daily, startDate: '2026-03-29', endDate: null, times: ['02:30'] };

    expect(findNextReminder(spring, new Date('2026-03-29T00:00:00Z')))
      .toEqual(new Date('2026-03-30T00:30:00Z'));
  });

  it('usa solo el primer instante de una hora repetida al volver al horario de invierno', () => {
    const autumn = { ...daily, startDate: '2026-10-25', endDate: null, times: ['02:30'] };

    expect(findNextReminder(autumn, new Date('2026-10-25T00:00:00Z')))
      .toEqual(new Date('2026-10-25T00:30:00Z'));
    expect(findNextReminder(autumn, new Date('2026-10-25T00:31:00Z')))
      .toEqual(new Date('2026-10-26T01:30:00Z'));
  });

  it('no encuentra avisos para una pauta pausada', () => {
    expect(findNextReminder({ ...daily, status: 'paused' }, new Date('2026-12-10T00:00:00Z')))
      .toBeNull();
  });

  it('omite pautas a demanda y salta días de reposo en ciclos on/off', () => {
    const asNeeded = { ...daily, scheduleKind: 'as_needed' as const, times: [] };
    expect(findNextReminder(asNeeded, new Date('2026-12-10T00:00:00Z'))).toBeNull();

    const cyclic = {
      ...daily,
      scheduleKind: 'cyclic' as const,
      cyclePattern: { type: 'on_off' as const, onDays: 2, offDays: 1 },
      endDate: '2026-12-15',
      times: ['09:00'],
    };
    expect(findNextReminder(cyclic, new Date('2026-12-09T22:00:00Z'), '09:00'))
      .toEqual(new Date('2026-12-10T08:00:00Z'));
    expect(findNextReminder(cyclic, new Date('2026-12-12T08:00:00Z'), '09:00'))
      .toEqual(new Date('2026-12-13T08:00:00Z'));
  });

  it('no programa avisos posteriores al instante de cierre de versión el mismo día', () => {
    const closedToday = {
      ...daily,
      endDate: '2026-12-10',
      times: ['09:00', '20:00'],
    };
    const bounds = { validThroughInstant: '2026-12-10T14:00:00.000Z' };
    expect(findNextReminder(closedToday, new Date('2026-12-10T06:00:00Z'), '20:00', bounds)).toBeNull();
    expect(findNextReminder(closedToday, new Date('2026-12-10T06:00:00Z'), '09:00', bounds))
      .toEqual(new Date('2026-12-10T08:00:00Z'));
  });
});
