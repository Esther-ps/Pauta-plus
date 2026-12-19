import { describe, expect, it } from 'vitest';
import { createPendingIntake, intakeKey, intakeStatusAt, isScheduleValidOn, listScheduledIntakes, transitionIntake } from './intake.js';
import {
  intakeSummaryPlannedCount,
  summarizeIntakes,
  summaryDateRange,
  summarizeIntakes as summarize,
} from './intake-summary.js';
import type { Intake, IntakeSchedule } from './intake.js';

const schedule: IntakeSchedule = {
  id: 'schedule-demo',
  productId: 'product-demo',
  doseAmount: '1',
  doseUnit: 'unidad',
  scheduleKind: 'temporary',
  cyclePattern: null,
  times: ['20:00', '08:00'],
  frequency: 'daily',
  weekdays: [],
  startDate: '2026-02-27',
  endDate: '2026-03-02',
  status: 'active',
};
const snapshot = { productId: 'product-demo', productName: 'Producto ficticio', doseAmount: '1', doseUnit: 'unidad' };
const intake = (plannedDate: string, plannedTime: string, status: Intake['status'] = 'pending'): Intake => ({ ...createPendingIntake(schedule, snapshot, plannedDate, plannedTime)!, status, actualAt: status === 'taken' ? '2026-03-01T10:00:00.000Z' : null });

describe('intakes domain', () => {
  it('genera ocurrencias inclusivas, ordenadas por hora y con identidad estable', () => {
    const rows = listScheduledIntakes(schedule, snapshot, '2026-02-27', '2026-03-03', '2026-02-27');
    expect(rows).toHaveLength(8);
    expect(rows.slice(0, 2).map((row) => row.plannedTime)).toEqual(['08:00', '20:00']);
    expect(intakeKey(rows[0])).toBe(intakeKey(rows[0]));
    expect(rows[0].plannedAt).toBe(new Date('2026-02-27T08:00:00').toISOString());
  });

  it('respeta frecuencia semanal, fechas de vigencia y versiones históricas', () => {
    const weekly = { ...schedule, frequency: 'weekly' as const, weekdays: [1, 3] as const, endDate: null };
    const validity = [{ from: '2026-03-01', through: '2026-03-05' }];
    const rows = listScheduledIntakes(weekly, snapshot, '2026-02-27', '2026-03-07', '2026-02-27', validity);
    expect([...new Set(rows.map((row) => row.plannedDate))]).toEqual(['2026-03-02', '2026-03-04']);
    expect(isScheduleValidOn('2026-03-06', weekly, validity)).toBe(false);
    expect(isScheduleValidOn('2026-03-02', { ...weekly, status: 'paused' }, validity)).toBe(true);
    expect(isScheduleValidOn('2026-03-02', { ...weekly, status: 'paused' })).toBe(false);
  });

  it('transiciona estado, guarda hora real y distingue pendiente futura de sin registrar', () => {
    const pending = intake('2026-03-01', '20:00');
    const taken = transitionIntake(pending, 'taken', new Date('2026-03-01T21:15:00Z'));
    expect(taken.actualAt).toBe('2026-03-01T21:15:00.000Z');
    expect(transitionIntake(taken, 'skipped', null).actualAt).toBeNull();
    expect(intakeStatusAt(intake('2026-03-02', '20:00'), new Date('2026-03-01T20:00:00Z'))).toBe('pending');
    expect(intakeStatusAt(pending, new Date('2026-03-01T20:00:00Z'))).toBe('unrecorded');
  });

  it('calcula rangos y resúmenes diarios, semanales y mensuales; futuras quedan fuera del denominador', () => {
    expect(summaryDateRange('2026-03-04', 'week')).toEqual({ fromDate: '2026-03-02', throughDate: '2026-03-08' });
    expect(summaryDateRange('2026-03-04', 'month')).toEqual({ fromDate: '2026-03-01', throughDate: '2026-03-31' });
    const result = summarizeIntakes(
      [intake('2026-03-01', '08:00', 'taken'), intake('2026-03-01', '09:00', 'skipped'), intake('2026-03-01', '10:00'), intake('2026-03-01', '20:00'), intake('2026-03-02', '20:00')],
      '2026-03-01', '2026-03-01', new Date('2026-03-01T12:00:00'),
    );
    expect(result).toMatchObject({ taken: 1, skipped: 1, unrecorded: 1, pending: 2, evaluable: 3, completionPercent: 33 });
    expect(intakeSummaryPlannedCount(result)).toBe(4);
    expect(result.evaluable + result.pending + result.unrecorded).toBe(6);
    expect(summarize([], '2026-03-01', '2026-03-01', new Date()).completionPercent).toBeNull();
    expect(summarize).toBe(summarizeIntakes);
  });

  it('excluye tomas a demanda del denominador de cumplimiento', () => {
    const asNeeded: Intake = {
      ...intake('2026-03-01', '14:30', 'taken'),
      occurrenceSeq: 0,
      intakeOrigin: 'as_needed',
      scheduleKindAtRecord: 'as_needed',
    };
    const result = summarizeIntakes(
      [intake('2026-03-01', '08:00', 'taken'), asNeeded],
      '2026-03-01',
      '2026-03-01',
      new Date('2026-03-01T20:00:00'),
    );
    expect(result).toMatchObject({ taken: 1, evaluable: 1, completionPercent: 100 });
  });
});
