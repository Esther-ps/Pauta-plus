import { describe, expect, it } from 'vitest';
import { parseStoredSchedule } from './parse-stored-schedule.js';

const legacyWeekly = {
  id: 'legacy-weekly',
  productId: 'product-demo',
  doseAmount: '1',
  doseUnit: 'unidad',
  times: ['09:00'],
  frequency: 'weekly',
  weekdays: [1, 3],
  startDate: '2026-01-01',
  endDate: '2026-12-31',
  status: 'active',
};

describe('parseStoredSchedule', () => {
  it('infiere scheduleKind y descarta cyclePattern en JSON legado sin tipo', () => {
    expect(parseStoredSchedule(legacyWeekly)).toMatchObject({
      scheduleKind: 'temporary',
      cyclePattern: null,
      frequency: 'weekly',
      weekdays: [1, 3],
    });
  });

  it('normaliza cyclePattern para pautas cíclicas', () => {
    expect(parseStoredSchedule({
      ...legacyWeekly,
      scheduleKind: 'cyclic',
      endDate: null,
      frequency: 'daily',
      weekdays: [],
      cyclePattern: { type: 'on_off', onDays: 2, offDays: 1 },
    })).toMatchObject({
      scheduleKind: 'cyclic',
      cyclePattern: { type: 'on_off', onDays: 2, offDays: 1 },
    });
  });
});