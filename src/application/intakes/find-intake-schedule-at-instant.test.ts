import { describe, expect, it } from 'vitest';
import type { IntakeScheduleRecord } from '../../domain/intakes/intake-repository.js';
import type { IntakeScheduleSource } from '../../domain/intakes/intake-repository.js';
import { findIntakeScheduleAtInstant } from './find-intake-schedule-at-instant.js';

function source(records: readonly IntakeScheduleRecord[]): IntakeScheduleSource {
  return {
    async findAll() { return records; },
    async findVersionsByScheduleId(id) { return records.filter((record) => record.schedule.id === id); },
  };
}

const record: IntakeScheduleRecord = {
  schedule: {
    id: 'schedule-a',
    productId: 'product-a',
    doseAmount: '1',
    doseUnit: 'unidad',
    scheduleKind: 'as_needed',
    cyclePattern: null,
    times: [],
    frequency: 'daily',
    weekdays: [],
    startDate: '2026-03-01',
    endDate: null,
    status: 'active',
  },
  snapshot: {
    productId: 'product-a',
    productName: 'Producto',
    doseAmount: '1',
    doseUnit: 'unidad',
  },
  knownFrom: '2026-03-01',
  validity: [{ from: '2026-03-01', through: '2026-03-01', throughInstant: '2026-03-01T18:00:00.000Z' }],
};

describe('findIntakeScheduleAtInstant', () => {
  it('respeta el instante de cierre de una versión el mismo día', async () => {
    const later: IntakeScheduleRecord = {
      ...record,
      knownFrom: '2026-03-01',
      schedule: { ...record.schedule, doseAmount: '2' },
      snapshot: { ...record.snapshot, doseAmount: '2' },
      validity: [{ from: '2026-03-01', through: null, fromInstant: '2026-03-01T18:00:00.000Z' }],
    };
    const foundMorning = await findIntakeScheduleAtInstant(
      source([record, later]),
      'schedule-a',
      new Date('2026-03-01T10:00:00.000Z'),
    );
    expect(foundMorning?.snapshot.doseAmount).toBe('1');
    const foundEvening = await findIntakeScheduleAtInstant(
      source([record, later]),
      'schedule-a',
      new Date('2026-03-01T19:00:00.000Z'),
    );
    expect(foundEvening?.snapshot.doseAmount).toBe('2');
  });
});