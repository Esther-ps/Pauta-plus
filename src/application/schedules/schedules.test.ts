import { describe, expect, it } from 'vitest';
import type { Product } from '../../domain/products/product.js';
import type { Schedule, ScheduleFieldInput } from '../../domain/schedules/schedule.js';
import type { ScheduleRepository } from '../../domain/schedules/schedule-repository.js';
import { withdrawConsent } from '../consent/withdraw-consent.js';
import { createFakeConsentRepository, createFakeProductRepository, grantedConsent } from '../products/test-fakes.js';
import { deleteSchedule } from './delete-schedule.js';
import { editSchedule } from './edit-schedule.js';
import { findSchedules } from './find-schedules.js';
import { pauseSchedule } from './pause-schedule.js';
import { registerSchedule } from './register-schedule.js';
import { resumeSchedule } from './resume-schedule.js';
import { finalizeSchedule } from './finalize-schedule.js';

const medication: Product = {
  id: 'medication', name: 'Medicamento ficticio', productType: 'medication',
  presentation: 'Ficticia', concentration: 'No usar para deducir dosis', notes: null, cimaNregistro: null, active: true,
};
const supplement: Product = {
  ...medication, id: 'supplement', name: 'Suplemento ficticio', productType: 'supplement',
};
const inactive: Product = { ...medication, id: 'inactive', active: false };
const fields: ScheduleFieldInput = {
  productId: medication.id, doseAmount: '0,12500', doseUnit: 'unidad de prueba',
  times: ['08:00', '21:00'], frequency: 'weekly', weekdays: [1, 7],
  startDate: '2028-02-29', endDate: '2028-03-10',
};

function setup() {
  const rows = new Map<string, Schedule>();
  const schedules: ScheduleRepository = {
    async findAll() { return [...rows.values()]; },
    async findById(id) { return rows.get(id) ?? null; },
    async save(schedule) { rows.set(schedule.id, schedule); },
    async deleteById(id) { rows.delete(id); },
  };
  let id = 0;
  return {
    schedules,
    consent: createFakeConsentRepository(grantedConsent()),
    products: createFakeProductRepository([medication, supplement, inactive]),
    ids: { next: () => `schedule-${++id}` },
  };
}

describe('schedule use cases', () => {
  it('registra ambos tipos de producto activo y consulta los valores introducidos', async () => {
    const deps = setup();
    const first = await registerSchedule(deps, fields);
    const second = await registerSchedule(deps, { ...fields, productId: supplement.id, frequency: 'once' });
    expect(first).toMatchObject({
      ok: true, value: { ...fields, productName: medication.name, productType: 'medication', status: 'active' },
    });
    expect(second).toMatchObject({
      ok: true, value: {
        productName: supplement.name, productType: 'supplement', doseAmount: fields.doseAmount,
        startDate: fields.startDate, times: fields.times, frequency: 'once', weekdays: [], endDate: null,
      },
    });
    if (!first.ok || !second.ok) throw new Error('expected two schedules');
    expect(await findSchedules(deps)).toEqual({ ok: true, value: [first.value, second.value] });
  });

  it('rechaza altas y cambios de asociación a productos inactivos o ausentes', async () => {
    const deps = setup();
    await registerSchedule(deps, fields);
    for (const [productId, code] of [[inactive.id, 'product.inactive'], ['gone', 'product.not_found']]) {
      expect(await registerSchedule(deps, { ...fields, productId })).toMatchObject({ ok: false, code });
      expect(await editSchedule(deps, { ...fields, productId, id: 'schedule-1' })).toMatchObject({ ok: false, code });
    }
    expect(await deps.schedules.findAll()).toHaveLength(1);
    expect(await deps.schedules.findById('schedule-1')).toMatchObject({ productId: medication.id });
  });

  it('edita, pausa, reanuda y elimina solo la pauta seleccionada', async () => {
    const deps = setup();
    await registerSchedule(deps, fields);
    await registerSchedule(deps, { ...fields, productId: supplement.id });
    const other = await deps.schedules.findById('schedule-2');
    const target = { id: 'schedule-1' };
    const edit = { ...fields, ...target, doseAmount: '0.75' };
    const parsed = await editSchedule(deps, edit);
    expect(parsed).toMatchObject({ ok: true, value: { doseAmount: '0.75', status: 'active' } });
    const paused = await pauseSchedule(deps, target);
    expect(paused).toMatchObject({ ok: true, value: { doseAmount: '0.75', times: fields.times, status: 'paused' } });
    expect(await pauseSchedule(deps, target)).toEqual(paused);
    expect(await resumeSchedule(deps, target)).toEqual(parsed);
    expect(await resumeSchedule(deps, target)).toEqual(parsed);
    expect(await deleteSchedule(deps, target)).toMatchObject({ ok: true });
    expect(await deps.schedules.findAll()).toEqual([other]);
    expect(await deps.products.findById(medication.id)).toEqual(medication);
  });

  it('conserva la última versión ante una edición incompatible', async () => {
    const deps = setup();
    await registerSchedule(deps, fields);
    const before = await deps.schedules.findById('schedule-1');
    expect(await editSchedule(deps, { ...fields, id: 'schedule-1', endDate: '2028-02-28' }))
      .toMatchObject({ ok: false, code: 'schedule.end_date_before_start' });
    expect(await deps.schedules.findById('schedule-1')).toEqual(before);
  });

  it('mantiene consulta y eliminación tras desactivar el producto asociado', async () => {
    const deps = setup();
    await registerSchedule(deps, fields);
    await deps.products.save({ ...medication, active: false });
    const result = await findSchedules(deps);
    if (!result.ok) throw new Error('expected schedules');
    expect(result.value[0]).toMatchObject({ productId: medication.id, productActive: false });
    expect(await editSchedule(deps, { ...fields, id: 'schedule-1', doseAmount: '2' }))
      .toMatchObject({ ok: true, value: { doseAmount: '2', productActive: false } });
    expect(await deleteSchedule(deps, { id: 'schedule-1' })).toMatchObject({ ok: true });
  });

  it('informa de la desaparición de una pauta al editar, pausar, reanudar o eliminar', async () => {
    const deps = setup();
    const target = { id: 'missing' };
    for (const result of await Promise.all([
      editSchedule(deps, { ...fields, ...target }),
      pauseSchedule(deps, target),
      resumeSchedule(deps, target),
      deleteSchedule(deps, target),
    ])) {
      expect(result).toMatchObject({ ok: false, code: 'schedule.not_found' });
    }
  });

  it('bloquea lectura y escritura sin consentimiento vigente', async () => {
    const deps = setup();
    await registerSchedule(deps, fields);
    const before = await deps.schedules.findAll();
    await withdrawConsent({ consent: deps.consent, clock: () => new Date('2026-03-01T10:00:00Z') });
    const target = { id: 'schedule-1' };
    for (const result of await Promise.all([
      findSchedules(deps), registerSchedule(deps, fields),
      editSchedule(deps, { ...fields, ...target }), pauseSchedule(deps, target),
      resumeSchedule(deps, target), deleteSchedule(deps, target),
    ])) {
      expect(result).toMatchObject({ ok: false, code: 'consent.required' });
    }
    expect(await deps.schedules.findAll()).toEqual(before);
    expect(await findSchedules({ ...deps, consent: createFakeConsentRepository() }))
      .toMatchObject({ ok: false, code: 'consent.required' });
  });

  it('finaliza solo pautas continuas con fecha de fin válida', async () => {
    const deps = setup();
    const clock = () => new Date('2028-03-05T12:00:00Z');
    await registerSchedule(deps, {
      ...fields,
      scheduleKind: 'continuous',
      frequency: 'daily',
      weekdays: [],
      startDate: '2028-03-01',
      endDate: null,
    });
    const finalized = await finalizeSchedule({ ...deps, clock }, { id: 'schedule-1', endDate: '2028-03-10' });
    expect(finalized).toMatchObject({ ok: true, value: { scheduleKind: 'continuous', endDate: '2028-03-10' } });
    expect(await finalizeSchedule({ ...deps, clock }, { id: 'schedule-1', endDate: '2028-02-28' }))
      .toMatchObject({ ok: false, code: 'schedule.end_date_before_start' });
    expect(await finalizeSchedule({ ...deps, clock }, { id: 'schedule-1', endDate: '2028-03-04' }))
      .toMatchObject({ ok: false, code: 'schedule.finalize_end_invalid' });
    await registerSchedule(deps, {
      ...fields,
      productId: supplement.id,
      scheduleKind: 'temporary',
      startDate: '2028-03-01',
      endDate: '2028-03-15',
    });
    expect(await finalizeSchedule({ ...deps, clock }, { id: 'schedule-2', endDate: '2028-03-20' }))
      .toMatchObject({ ok: false, code: 'schedule.finalize_not_continuous' });
  });

  it('devuelve un código técnico sin datos de la pauta cuando falla el puerto de escritura', async () => {
    const deps = setup();
    const failing: ScheduleRepository = {
      ...deps.schedules,
      async save() { throw new Error('fallo con información local ficticia'); },
    };
    expect(await registerSchedule({ ...deps, schedules: failing }, fields)).toEqual({
      ok: false, kind: 'TECHNICAL', code: 'technical.unexpected',
    });
    expect(await deps.schedules.findAll()).toEqual([]);
  });
});
