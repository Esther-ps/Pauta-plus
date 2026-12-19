import { describe, expect, it } from 'vitest';
import type { Intake } from './intake.js';
import type { IntakeScheduleRecord } from './intake-repository.js';
import {
  buildMedicationReportScheduleSections,
  civilDaysInclusive,
  groupIntakeHistoryByDate,
  MEDICATION_REPORT_MAX_CIVIL_DAYS,
  scheduleVersionOverlapsRange,
  scheduleVersionRole,
  validateMedicationReportRange,
} from './medication-report.js';
import type { Product } from '../products/product.js';

const product: Product = {
  id: 'product-demo',
  name: 'Producto ficticio',
  productType: 'medication',
  presentation: 'comprimido',
  concentration: '500 mg',
  notes: null,
  cimaNregistro: null,
  active: true,
};

const baseSchedule = {
  id: 'schedule-demo',
  productId: product.id,
  doseAmount: '1',
  doseUnit: 'unidad',
  scheduleKind: 'continuous' as const,
  cyclePattern: null,
  times: ['08:00'],
  frequency: 'daily' as const,
  weekdays: [] as const,
  startDate: '2026-03-01',
  endDate: null,
  status: 'active' as const,
};

const currentRecord: IntakeScheduleRecord = {
  schedule: baseSchedule,
  snapshot: { productId: product.id, productName: product.name, doseAmount: '2', doseUnit: 'unidades' },
  knownFrom: '2026-03-06',
  validity: [{ from: '2026-03-06', through: null }],
};

const historicalRecord: IntakeScheduleRecord = {
  schedule: { ...baseSchedule, doseAmount: '1' },
  snapshot: { productId: product.id, productName: product.name, doseAmount: '1', doseUnit: 'unidad' },
  knownFrom: '2026-03-01',
  validity: [{ from: '2026-03-01', through: '2026-03-05', throughInstant: '2026-03-05T20:00:00.000Z' }],
};

describe('medication report domain', () => {
  it('cuenta días civiles inclusivos y rechaza rangos largos o incoherentes', () => {
    expect(civilDaysInclusive('2026-01-01', '2026-01-01')).toBe(1);
    expect(civilDaysInclusive('2026-01-01', '2026-12-31')).toBe(365);
    expect(validateMedicationReportRange('2026-01-01', '2027-01-02')).toMatchObject({ code: 'report.range_too_long' });
    expect(validateMedicationReportRange('2026-03-05', '2026-03-01')).toMatchObject({ code: 'intake.range_invalid' });
    expect(MEDICATION_REPORT_MAX_CIVIL_DAYS).toBe(366);
  });

  it('detecta solapamiento de versiones y el papel vigente o histórico', () => {
    expect(scheduleVersionOverlapsRange(historicalRecord, '2026-03-02', '2026-03-10')).toBe(true);
    expect(scheduleVersionOverlapsRange(historicalRecord, '2026-03-06', '2026-03-10')).toBe(false);
    expect(scheduleVersionRole(historicalRecord)).toBe('historical');
    expect(scheduleVersionRole(currentRecord)).toBe('current');
  });

  it('construye secciones con datos de producto y agrupa historial por fecha', () => {
    const products = new Map([[product.id, product]]);
    const sections = buildMedicationReportScheduleSections(
      [historicalRecord, currentRecord],
      products,
      '2026-03-01',
      '2026-03-10',
    );
    expect(sections).toHaveLength(2);
    expect(sections.map((item) => item.versionRole)).toEqual(['historical', 'current']);
    expect(sections[0]).toMatchObject({
      versionRole: 'historical',
      concentration: null,
      presentation: '',
      snapshotDoseAmount: '1',
    });
    expect(sections[1]).toMatchObject({
      versionRole: 'current',
      concentration: '500 mg',
      presentation: 'comprimido',
    });

    const renamed = new Map([
      [product.id, { ...product, name: 'Nombre actualizado', concentration: '999 mg', presentation: 'cápsula' }],
    ]);
    const historicalOnly = buildMedicationReportScheduleSections(
      [historicalRecord],
      renamed,
      '2026-03-01',
      '2026-03-05',
    );
    expect(historicalOnly[0]).toMatchObject({
      productName: historicalRecord.snapshot.productName,
      concentration: null,
      presentation: '',
    });

    const intake = (date: string, time: string): Intake => ({
      scheduleId: baseSchedule.id,
      plannedDate: date,
      plannedTime: time,
      occurrenceSeq: 0,
      plannedAt: new Date(`${date}T${time}:00`).toISOString(),
      actualAt: null,
      status: 'pending',
      productId: product.id,
      productName: product.name,
      doseAmount: '1',
      doseUnit: 'unidad',
      intakeOrigin: 'scheduled',
      scheduleKindAtRecord: 'continuous',
    });
    expect(groupIntakeHistoryByDate([intake('2026-03-01', '08:00'), intake('2026-03-02', '08:00')])).toEqual([
      { date: '2026-03-02', intakes: [intake('2026-03-02', '08:00')] },
      { date: '2026-03-01', intakes: [intake('2026-03-01', '08:00')] },
    ]);
  });
});