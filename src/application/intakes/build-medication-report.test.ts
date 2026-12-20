import { describe, expect, it } from 'vitest';
import type { Intake, IntakeOccurrenceKey } from '../../domain/intakes/intake.js';
import type { IntakeRepository, IntakeScheduleRecord } from '../../domain/intakes/intake-repository.js';
import type { ConsentRecord } from '../../domain/consent/consent-record.js';
import { PRIVACY_PURPOSE_VERSION } from '../consent/privacy-purpose.js';
import { createFakePostponementRepository, createFakeProductRepository } from '../products/test-fakes.js';
import type { MedicationReportDeps } from './build-medication-report.js';
import { buildMedicationReport } from './build-medication-report.js';
import { recordIntake } from './change-intake.js';
import { findDailyIntakes } from './find-daily-intakes.js';

const now = new Date('2026-03-10T12:00:00.000Z');

const product = {
  id: 'product-demo',
  name: 'Producto ficticio',
  productType: 'medication' as const,
  presentation: 'comprimido',
  concentration: '500 mg',
  notes: null,
  cimaNregistro: null,
  active: true,
};

const currentRecord: IntakeScheduleRecord = {
  schedule: {
    id: 'schedule-demo',
    productId: product.id,
    doseAmount: '2',
    doseUnit: 'unidades',
    times: ['08:00', '18:00'],
    frequency: 'daily',
    weekdays: [],
    scheduleKind: 'continuous',
    cyclePattern: null,
    startDate: '2026-03-01',
    endDate: null,
    status: 'active',
  },
  snapshot: { productId: product.id, productName: product.name, doseAmount: '2', doseUnit: 'unidades' },
  knownFrom: '2026-03-06',
  validity: [{ from: '2026-03-06', through: null }],
};

const historicalRecord: IntakeScheduleRecord = {
  schedule: {
    ...currentRecord.schedule,
    doseAmount: '1',
    doseUnit: 'unidad',
  },
  snapshot: { productId: product.id, productName: product.name, doseAmount: '1', doseUnit: 'unidad' },
  knownFrom: '2026-03-01',
  validity: [{ from: '2026-03-01', through: '2026-03-05' }],
};

function setup(consented = true) {
  const rows = new Map<string, Intake>();
  const keyOf = (key: IntakeOccurrenceKey) => `${key.scheduleId}/${key.plannedDate}/${key.plannedTime}`;
  const intakes: IntakeRepository = {
    findByKey: async (key) => rows.get(keyOf(key)) ?? null,
    findByDate: async (date) => [...rows.values()].filter((item) => item.plannedDate === date),
    findHistory: async (filter) =>
      [...rows.values()].filter(
        (item) =>
          item.plannedDate >= filter.fromDate &&
          item.plannedDate <= filter.throughDate &&
          (!filter.productId || item.productId === filter.productId),
      ),
    save: async (item) => {
      rows.set(keyOf(item), item);
    },
    saveMany: async (items) => {
      for (const item of items) if (!rows.has(keyOf(item))) rows.set(keyOf(item), item);
    },
    deleteByKey: async (key) => {
      rows.delete(keyOf(key));
    },
  };
  let consent: ConsentRecord | null = consented
    ? { grantedAt: '2026-03-01T00:00:00.000Z', purposeVersion: PRIVACY_PURPOSE_VERSION, withdrawnAt: null }
    : null;
  const schedules = {
    findAll: async () => [historicalRecord, currentRecord] as IntakeScheduleRecord[],
    findVersionsByScheduleId: async (id: string) =>
      id === currentRecord.schedule.id ? [historicalRecord, currentRecord] : [],
  };
  const products = createFakeProductRepository([product]);
  const deps: MedicationReportDeps = {
    intakes,
    consent: {
      findCurrent: async () => consent,
      save: async (value) => {
        consent = value;
      },
    },
    schedules,
    postponements: createFakePostponementRepository(),
    products,
    clock: () => now,
  };
  return { deps, rows, products, schedules };
}

describe('buildMedicationReport', () => {
  it('exige consentimiento y valida fechas y longitud del intervalo', async () => {
    const { deps } = setup(false);
    expect(await buildMedicationReport(deps, { fromDate: '2026-03-01', throughDate: '2026-03-05' })).toMatchObject({
      ok: false,
      code: 'consent.required',
    });
    expect(await buildMedicationReport(deps, { fromDate: 'bad', throughDate: '2026-03-05' })).toMatchObject({
      ok: false,
      code: 'intake.date_invalid',
    });
    const granted = setup(true);
    expect(await buildMedicationReport(granted.deps, { fromDate: '2026-01-01', throughDate: '2027-01-02' })).toMatchObject({
      ok: false,
      code: 'report.range_too_long',
    });
  });

  it('monta resumen, historial y pautas vigentes e históricas sin mutar repositorios', async () => {
    const { deps, rows, products } = setup();
    const initialProductSnapshot = JSON.stringify(products.items);
    const initialRows = rows.size;

    await findDailyIntakes(deps, '2026-03-02');
    await recordIntake(deps, {
      scheduleId: currentRecord.schedule.id,
      plannedDate: '2026-03-02',
      plannedTime: '08:00',
      status: 'taken',
    });

    const result = await buildMedicationReport(deps, { fromDate: '2026-03-01', throughDate: '2026-03-10' });
    expect(result).toMatchObject({ ok: true });
    if (!result.ok) return;

    expect(result.value.summary).toMatchObject({ fromDate: '2026-03-01', throughDate: '2026-03-10' });
    expect(result.value.scheduleSections.map((section) => section.versionRole)).toEqual(['historical', 'current']);
    expect(result.value.historyByDate.length).toBeGreaterThan(0);
    expect(result.value.disclaimerKey).toBe('medication_report.non_clinical_notice');
    expect(JSON.stringify(products.items)).toBe(initialProductSnapshot);
    expect(rows.size).toBeGreaterThan(initialRows);
    expect(rows.size).toBeGreaterThan(0);
  });

  it('genera informe vacío pero válido cuando no hay tomas en el intervalo', async () => {
    const { deps } = setup();
    const result = await buildMedicationReport(deps, { fromDate: '2026-04-01', throughDate: '2026-04-05' });
    expect(result).toMatchObject({ ok: true });
    if (!result.ok) return;
    expect(result.value.historyByDate).toEqual([]);
    expect(result.value.summary.evaluable).toBe(0);
    expect(result.value.scheduleSections).toHaveLength(1);
    expect(result.value.scheduleSections[0]?.versionRole).toBe('current');
  });
});