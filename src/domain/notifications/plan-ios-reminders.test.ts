import { describe, expect, it } from 'vitest';
import type { ScheduleReminder } from './notification-scheduler.js';
import { appleWeekday, occurrenceForRepeatingNotice, planIosReminders } from './plan-ios-reminders.js';

const now = new Date(2026, 11, 10, 8, 0, 0);

function rule(overrides: Partial<ScheduleReminder> = {}): ScheduleReminder {
  return {
    scheduleId: 'schedule-demo',
    time: '09:00',
    scheduleKind: 'continuous',
    cyclePattern: null,
    frequency: 'daily',
    weekdays: [],
    startDate: '2026-12-01',
    endDate: null,
    ...overrides,
  };
}

describe('plan iOS reminders', () => {
  it('repite una pauta diaria indefinida con la hora local y sin fecha absoluta', () => {
    const { plans, limited } = planIosReminders({
      rules: [rule()],
      postponements: [],
      now,
      capacity: 64,
    });

    expect(limited).toBe(false);
    expect(plans).toHaveLength(1);
    expect(plans[0]).toMatchObject({
      repeating: true,
      kind: 'repeat',
      match: { hour: 9, minute: 0 },
    });
    expect(plans[0].match).not.toHaveProperty('year');
    expect(plans[0].match).not.toHaveProperty('weekday');
  });

  it('repite cada día semanal elegido y traduce el domingo al calendario de Apple', () => {
    expect(appleWeekday(1)).toBe(2);
    expect(appleWeekday(7)).toBe(1);
    const { plans } = planIosReminders({
      rules: [rule({ frequency: 'weekly', weekdays: [1, 7] })],
      postponements: [],
      now,
      capacity: 64,
    });

    expect(plans.map((plan) => plan.match.weekday).sort()).toEqual([1, 2]);
    expect(plans.every((plan) => plan.repeating && plan.match.hour === 9)).toBe(true);
  });

  it('deja una dosis única, una temporal y un ciclo como avisos sueltos', () => {
    const once = rule({
      scheduleId: 'once',
      scheduleKind: 'single_dose',
      frequency: 'once',
      startDate: '2026-12-10',
    });
    const temporary = rule({
      scheduleId: 'temporary',
      scheduleKind: 'temporary',
      endDate: '2026-12-12',
      time: '18:00',
    });
    const cyclic = rule({
      scheduleId: 'cyclic',
      scheduleKind: 'cyclic',
      cyclePattern: { type: 'on_off', onDays: 2, offDays: 1 },
      time: '12:00',
    });
    const { plans } = planIosReminders({ rules: [once, temporary, cyclic], postponements: [], now, capacity: 64 });

    expect(plans.every((plan) => plan.repeating === false)).toBe(true);
    expect(plans.some((plan) => plan.reminder.scheduleId === 'once' && plan.match.year === 2026 && plan.plannedDate === '2026-12-10')).toBe(true);
    expect(plans.some((plan) => plan.reminder.scheduleId === 'temporary' && plan.plannedDate > '2026-12-12')).toBe(false);
    expect(plans.some((plan) => plan.reminder.scheduleId === 'cyclic' && plan.repeating)).toBe(false);
  });

  it('no repite una diaria cuya fecha de inicio aún no ha llegado', () => {
    const { plans } = planIosReminders({
      rules: [rule({ startDate: '2026-12-20' })],
      postponements: [],
      now,
      capacity: 4,
    });

    expect(plans.every((plan) => plan.repeating === false && plan.plannedDate >= '2026-12-20')).toBe(true);
    expect(plans).toHaveLength(4);
  });

  it('aplaza una ocurrencia y mantiene el resto de los días en avisos repetidos', () => {
    const { plans } = planIosReminders({
      rules: [rule()],
      postponements: [{
        scheduleId: 'schedule-demo',
        plannedDate: '2026-12-10',
        plannedTime: '09:00',
        postponedUntil: '2026-12-10T09:15:00',
      }],
      now,
      capacity: 64,
    });
    const postponed = plans.filter((plan) => plan.kind === 'postponed');
    const repeats = plans.filter((plan) => plan.repeating);

    expect(postponed).toHaveLength(1);
    expect(postponed[0].match).toMatchObject({ year: 2026, month: 12, day: 10, hour: 9, minute: 15 });
    expect(repeats).toHaveLength(6);
    expect(repeats.every((plan) => plan.match.weekday !== undefined)).toBe(true);
    expect(plans.some((plan) =>
      plan.kind === 'schedule' && plan.plannedDate === '2026-12-10' && plan.plannedTime === '09:00')).toBe(false);
    expect(plans.some((plan) => plan.kind === 'schedule' && plan.plannedDate > '2026-12-10')).toBe(true);
  });

  it('conserva el aviso más próximo cuando la cola no admite los dos', () => {
    const { plans, limited } = planIosReminders({
      rules: [
        rule({ scheduleId: 'later', scheduleKind: 'single_dose', frequency: 'once', startDate: '2026-12-20' }),
        rule({ scheduleId: 'sooner', scheduleKind: 'single_dose', frequency: 'once', startDate: '2026-12-10' }),
      ],
      postponements: [],
      now,
      capacity: 1,
    });

    expect(limited).toBe(true);
    expect(plans.map((plan) => plan.reminder.scheduleId)).toEqual(['sooner']);
  });

  it('resuelve la ocurrencia de un aviso repetido con el reloj local', () => {
    const morning = new Date(2026, 11, 10, 9, 5, 0);
    const before = new Date(2026, 11, 10, 8, 0, 0);

    expect(occurrenceForRepeatingNotice(morning, '09:00', 'daily', [])).toEqual({
      plannedDate: '2026-12-10',
      plannedTime: '09:00',
    });
    expect(occurrenceForRepeatingNotice(before, '09:00', 'daily', [])).toEqual({
      plannedDate: '2026-12-09',
      plannedTime: '09:00',
    });
  });
});
