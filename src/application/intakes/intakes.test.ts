import { describe, expect, it } from 'vitest';
import { intakeKey, type Intake, type IntakeOccurrenceKey } from '../../domain/intakes/intake.js';
import type { IntakeRepository, IntakeScheduleRecord } from '../../domain/intakes/intake-repository.js';
import type { ConsentRecord } from '../../domain/consent/consent-record.js';
import { PRIVACY_PURPOSE_VERSION } from '../consent/privacy-purpose.js';
import type { IntakeDeps } from './intake-access.js';
import { recordIntake, correctIntake } from './change-intake.js';
import { findDailyIntakes } from './find-daily-intakes.js';
import { findIntakeHistory } from './find-intake-history.js';
import { findIntakeSummary } from './find-intake-summary.js';
import { findReminderIntakeByToken } from './find-reminder-intake-by-token.js';
import { ensureIntakesThrough } from './intake-generation.js';
import { recordAsNeededIntake } from './record-as-needed-intake.js';
import { createFakePostponementRepository } from '../products/test-fakes.js';

const now = new Date('2026-03-02T12:00:00.000Z');
const record: IntakeScheduleRecord = {
  schedule: {
    id: 'schedule-demo',
    productId: 'product-demo',
    doseAmount: '1',
    doseUnit: 'unidad',
    scheduleKind: 'continuous',
    cyclePattern: null,
    times: ['08:00', '18:00'],
    frequency: 'daily',
    weekdays: [],
    startDate: '2026-03-01',
    endDate: null,
    status: 'active',
  },
  snapshot: { productId: 'product-demo', productName: 'Producto ficticio', doseAmount: '1', doseUnit: 'unidad' },
  knownFrom: '2026-03-01', validity: [{ from: '2026-03-01', through: null }],
};

function setup(consented = true, purposeVersion = PRIVACY_PURPOSE_VERSION) {
  const rows = new Map<string, Intake>();
  const keyOf = (k: IntakeOccurrenceKey) => intakeKey(k);
  const intakes: IntakeRepository = {
    findByKey: async (key) => rows.get(keyOf(key)) ?? null,
    findReminderKey: async (token) => token === '29f4fd09-05f0-4bdb-b743-d37da7aa2c73' ? { scheduleId: record.schedule.id, plannedDate: '2026-03-02', plannedTime: '08:00' } : null,
    findByDate: async (date) => [...rows.values()].filter((item) => item.plannedDate === date),
    findHistory: async (filter) => [...rows.values()].filter((item) => item.plannedDate >= filter.fromDate && item.plannedDate <= filter.throughDate && (!filter.productId || item.productId === filter.productId)),
    save: async (item) => { rows.set(keyOf(item), item); },
    saveMany: async (items) => { for (const item of items) if (!rows.has(keyOf(item))) rows.set(keyOf(item), item); },
    deleteByKey: async (key) => { rows.delete(keyOf(key)); },
  };
  let consent: ConsentRecord | null = consented ? { grantedAt: '2026-03-01T00:00:00.000Z', purposeVersion, withdrawnAt: null } : null;
    const postponements = createFakePostponementRepository();
    const deps: IntakeDeps = {
      intakes,
      consent: { findCurrent: async () => consent, save: async (value) => { consent = value; } },
      schedules: { findAll: async () => [record], findVersionsByScheduleId: async (id) => id === record.schedule.id ? [record] : [] },
      postponements,
      clock: () => now,
    };
    return { deps, rows, postponements };
}

describe('intake use cases', () => {
  it('bloquea la generación y el acceso con la versión anterior hasta renovar el consentimiento', async () => {
    const { deps, rows } = setup(true, 'privacy-v1');
    const date = '2026-03-02';
    const key = { scheduleId: record.schedule.id, plannedDate: date, plannedTime: '08:00' };
    const token = '29f4fd09-05f0-4bdb-b743-d37da7aa2c73';
    const expected = { ok: false, code: 'consent.required' };
    await ensureIntakesThrough(deps.intakes, deps.schedules, deps.consent, date, date);
    expect(await findDailyIntakes(deps, date)).toMatchObject(expected);
    expect(await findIntakeHistory(deps, { fromDate: date, throughDate: date })).toMatchObject(expected);
    expect(await findIntakeSummary(deps, date, 'day')).toMatchObject(expected);
    expect(await recordIntake(deps, { ...key, status: 'taken' })).toMatchObject(expected);
    expect(await correctIntake(deps, { ...key, status: 'skipped' })).toMatchObject(expected);
    expect(await findReminderIntakeByToken(deps, token)).toMatchObject(expected);
    expect(rows.size).toBe(0);

    await deps.consent.save({ grantedAt: new Date(`${date}T12:00:00`).toISOString(), purposeVersion: PRIVACY_PURPOSE_VERSION, withdrawnAt: null });
    expect(await findDailyIntakes(deps, date)).toMatchObject({ ok: true, value: [{ plannedTime: '18:00' }] });
    expect(await findReminderIntakeByToken(deps, token)).toMatchObject({ ok: false, code: 'intake.not_found' });
  });

  it('exige consentimiento para el panel, el historial y los tokens de recordatorio', async () => {
    const { deps } = setup(false);
    expect(await findDailyIntakes(deps, '2026-03-02')).toMatchObject({ ok: false, code: 'consent.required' });
    expect(await findIntakeHistory(deps, { fromDate: '2026-03-01', throughDate: '2026-03-02' })).toMatchObject({ ok: false, code: 'consent.required' });
    expect(await findReminderIntakeByToken(deps, '29f4fd09-05f0-4bdb-b743-d37da7aa2c73')).toMatchObject({ ok: false, code: 'consent.required' });
  });

  it('registra una toma y permite rectificar su hora real sin alterar la prevista', async () => {
    const { deps } = setup();
    const key = { scheduleId: 'schedule-demo', plannedDate: '2026-03-02', plannedTime: '08:00' };
    await findDailyIntakes(deps, '2026-03-02');
    const result = await recordIntake(deps, { ...key, status: 'taken', actualAt: '2026-03-02T09:10:00.000Z' });
    expect(result).toMatchObject({ ok: true });
    if (!result.ok) return;
    expect(result.value).toMatchObject({ plannedTime: '08:00', plannedAt: new Date('2026-03-02T08:00:00').toISOString(), actualAt: '2026-03-02T09:10:00.000Z', status: 'taken' });
    const corrected = await correctIntake(deps, { ...key, status: 'taken', actualAt: '2026-03-02T10:20:00.000Z' });
    expect(corrected).toMatchObject({ ok: true, value: { plannedTime: '08:00', actualAt: '2026-03-02T10:20:00.000Z' } });
    expect(await correctIntake(deps, { scheduleId: key.scheduleId, plannedDate: key.plannedDate, plannedTime: key.plannedTime, status: 'taken', actualAt: '2026-03-02T13:00:00.000Z' })).toMatchObject({ ok: false, code: 'intake.actual_time_invalid' });
  });

  it('retira al deshacer solo la toma adelantada que perdió vigencia', async () => {
    const { deps } = setup();
    const date = '2026-03-02';
    const due = { scheduleId: record.schedule.id, plannedDate: date, plannedTime: '08:00' };
    const future = { ...due, plannedTime: '18:00' };
    await findDailyIntakes(deps, date);
    await recordIntake(deps, { ...due, status: 'taken' });
    await recordIntake(deps, { ...future, status: 'skipped' });

    const closed = { ...record, validity: [{
      from: record.knownFrom, through: date, throughInstant: new Date(`${date}T12:00:00`).toISOString(),
    }] };
    deps.schedules.findAll = async () => [closed];
    deps.schedules.findVersionsByScheduleId = async () => [closed];

    expect(await correctIntake(deps, { ...future, status: 'pending' })).toEqual({ ok: true, value: null });
    expect(await recordIntake(deps, { ...future, status: 'taken' })).toMatchObject({ ok: false, code: 'intake.not_found' });
    expect(await correctIntake(deps, { ...due, status: 'pending' })).toMatchObject({
      ok: true, value: { ...due, status: 'pending', actualAt: null },
    });
    expect(await findDailyIntakes(deps, date)).toMatchObject({ ok: true, value: [due] });
  });

  it('ordena historial, filtra por producto y calcula resumen sin contar tomas futuras', async () => {
    const { deps } = setup();
    await findDailyIntakes(deps, '2026-03-02');
    await recordIntake(deps, { scheduleId: 'schedule-demo', plannedDate: '2026-03-02', plannedTime: '08:00', status: 'skipped' });
    const history = await findIntakeHistory(deps, { fromDate: '2026-03-02', throughDate: '2026-03-02', productId: 'product-demo' });
    expect(history).toMatchObject({ ok: true, value: [{ plannedTime: '18:00' }, { plannedTime: '08:00', status: 'skipped' }] });
    const summary = await findIntakeSummary(deps, '2026-03-02', 'day');
    expect(summary).toMatchObject({ ok: true, value: { skipped: 1, pending: 1, evaluable: 1, completionPercent: 0 } });
    expect(await findIntakeHistory(deps, { fromDate: '2026-03-03', throughDate: '2026-03-02' })).toMatchObject({ ok: false, code: 'intake.range_invalid' });
  });

  it('expone el aplazamiento activo en el panel y lo cancela al registrar la toma', async () => {
    const { deps, rows, postponements } = setup();
    const key = { scheduleId: record.schedule.id, plannedDate: '2026-03-02', plannedTime: '08:00' };
    await findDailyIntakes(deps, '2026-03-02');
    await postponements.save({ ...key, postponedUntil: '2026-03-02T12:20:00.000Z' });

    const daily = await findDailyIntakes(deps, '2026-03-02');
    expect(daily).toMatchObject({
      ok: true,
      value: [
        expect.objectContaining({ ...key, postponedUntil: '2026-03-02T12:20:00.000Z' }),
        expect.objectContaining({ plannedTime: '18:00', postponedUntil: null }),
      ],
    });

    await recordIntake(deps, { ...key, status: 'taken' });
    expect(postponements.items).toHaveLength(0);
    expect(rows.get(intakeKey(key))).toMatchObject({
      plannedTime: '08:00',
      status: 'taken',
    });
  });

  it('registra tomas a demanda con secuencia incremental y sin mezclar tipos', async () => {
    const { deps, rows } = setup();
    const asNeeded: IntakeScheduleRecord = {
      ...record,
      schedule: {
        ...record.schedule,
        scheduleKind: 'as_needed',
        times: [],
        frequency: 'daily',
      },
    };
    deps.schedules.findAll = async () => [asNeeded];
    deps.schedules.findVersionsByScheduleId = async (id) => (id === asNeeded.schedule.id ? [asNeeded] : []);

    const actualAt = new Date('2026-03-02T10:15:00');
    const plannedTime = `${String(actualAt.getHours()).padStart(2, '0')}:${String(actualAt.getMinutes()).padStart(2, '0')}`;
    const first = await recordAsNeededIntake(deps, { scheduleId: asNeeded.schedule.id, actualAt: actualAt.toISOString() });
    expect(first).toMatchObject({
      ok: true,
      value: {
        plannedDate: '2026-03-02',
        plannedTime,
        occurrenceSeq: 0,
        status: 'taken',
        intakeOrigin: 'as_needed',
        scheduleKindAtRecord: 'as_needed',
      },
    });
    const second = await recordAsNeededIntake(deps, { scheduleId: asNeeded.schedule.id, actualAt: actualAt.toISOString() });
    expect(second).toMatchObject({ ok: true, value: { occurrenceSeq: 1 } });
    expect(rows.size).toBe(2);
    expect(await recordAsNeededIntake(deps, { scheduleId: 'missing', actualAt: '2026-03-02T10:15:00.000Z' }))
      .toMatchObject({ ok: false, code: 'schedule.not_found' });
    deps.schedules.findVersionsByScheduleId = async (id) => (id === record.schedule.id ? [record] : []);
    expect(await recordAsNeededIntake(deps, { scheduleId: record.schedule.id }))
      .toMatchObject({ ok: false, code: 'schedule.as_needed_invalid' });
  });

  it('elige la versión de pauta vigente en el instante de la toma a demanda', async () => {
    const { deps, rows } = setup();
    const base = {
      ...record.schedule,
      scheduleKind: 'as_needed' as const,
      times: [] as string[],
      frequency: 'daily' as const,
    };
    const firstVersion: IntakeScheduleRecord = {
      schedule: { ...base, doseAmount: '1', status: 'active' },
      snapshot: { ...record.snapshot, doseAmount: '1' },
      knownFrom: '2026-03-01',
      validity: [{ from: '2026-03-01', through: '2026-03-01' }],
    };
    const secondVersion: IntakeScheduleRecord = {
      schedule: { ...base, doseAmount: '2', status: 'active' },
      snapshot: { ...record.snapshot, doseAmount: '2' },
      knownFrom: '2026-03-02',
      validity: [{ from: '2026-03-02', through: null }],
    };
    deps.schedules.findVersionsByScheduleId = async (id) =>
      (id === base.id ? [firstVersion, secondVersion] : []);

    const onFirstDay = await recordAsNeededIntake(deps, {
      scheduleId: base.id,
      actualAt: '2026-03-01T11:00:00.000Z',
    });
    expect(onFirstDay).toMatchObject({ ok: true, value: { doseAmount: '1' } });

    const onSecondDay = await recordAsNeededIntake(deps, {
      scheduleId: base.id,
      actualAt: '2026-03-02T11:00:00.000Z',
    });
    expect(onSecondDay).toMatchObject({ ok: true, value: { doseAmount: '2' } });
    expect(rows.size).toBe(2);
  });

  it('rechaza tomas a demanda en versiones pausadas o de otro tipo', async () => {
    const { deps } = setup();
    const asNeeded = {
      ...record.schedule,
      scheduleKind: 'as_needed' as const,
      times: [] as string[],
      frequency: 'daily' as const,
    };
    deps.schedules.findVersionsByScheduleId = async (id) => {
      if (id !== asNeeded.id) return [];
      return [{
        schedule: { ...asNeeded, status: 'paused' as const },
        snapshot: record.snapshot,
        knownFrom: '2026-03-02',
        validity: [{ from: '2026-03-02', through: null }],
      }];
    };
    expect(await recordAsNeededIntake(deps, {
      scheduleId: asNeeded.id,
      actualAt: '2026-03-02T11:00:00.000Z',
    })).toMatchObject({ ok: false, code: 'schedule.as_needed_invalid' });

    deps.schedules.findVersionsByScheduleId = async (id) => {
      if (id !== record.schedule.id) return [];
      return [{
        ...record,
        validity: [{ from: '2026-03-02', through: null }],
      }];
    };
    expect(await recordAsNeededIntake(deps, {
      scheduleId: record.schedule.id,
      actualAt: '2026-03-02T11:00:00.000Z',
    })).toMatchObject({ ok: false, code: 'schedule.as_needed_invalid' });
  });

  it('rechaza tomas a demanda fuera de la vigencia de la pauta', async () => {
    const { deps } = setup();
    const bounded: IntakeScheduleRecord = {
      ...record,
      schedule: {
        ...record.schedule,
        scheduleKind: 'as_needed',
        times: [],
        frequency: 'daily',
        startDate: '2026-03-01',
        endDate: '2026-03-01',
      },
      validity: [{ from: '2026-03-01', through: '2026-03-01' }],
    };
    deps.schedules.findAll = async () => [bounded];
    deps.schedules.findVersionsByScheduleId = async (id) => (id === bounded.schedule.id ? [bounded] : []);
    expect(await recordAsNeededIntake(deps, {
      scheduleId: bounded.schedule.id,
      actualAt: '2026-03-02T10:00:00.000Z',
    })).toMatchObject({ ok: false, code: 'schedule.as_needed_invalid' });
  });

  it('rechaza tokens inválidos y resuelve el token válido a su ocurrencia', async () => {
    const { deps } = setup();
    expect(await findReminderIntakeByToken(deps, 'token-falso')).toMatchObject({ ok: false, code: 'intake.not_found' });
    const found = await findReminderIntakeByToken(deps, '29f4fd09-05f0-4bdb-b743-d37da7aa2c73');
    expect(found).toMatchObject({ ok: true, value: { scheduleId: 'schedule-demo', plannedDate: '2026-03-02', plannedTime: '08:00' } });
  });
});
