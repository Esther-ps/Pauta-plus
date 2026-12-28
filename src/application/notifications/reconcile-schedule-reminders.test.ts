import { describe, expect, it, vi } from 'vitest';
import type {
  ScheduleReminder,
  ScheduleReminderPermission,
  ScheduleReminderScheduler,
} from '../../domain/notifications/notification-scheduler.js';
import type { Product } from '../../domain/products/product.js';
import type { Schedule } from '../../domain/schedules/schedule.js';
import type { ScheduleRepository } from '../../domain/schedules/schedule-repository.js';
import { PRIVACY_PURPOSE_VERSION } from '../consent/privacy-purpose.js';
import type { Intake } from '../../domain/intakes/intake.js';
import type { IntakeOccurrenceKey } from '../../domain/intakes/intake.js';
import type { PostponedScheduleReminder } from '../../domain/notifications/notification-scheduler.js';
import {
  createFakeConsentRepository,
  createFakePostponementRepository,
  createFakeProductRepository,
  grantedConsent,
} from '../products/test-fakes.js';
import type { IntakeScheduleRecord } from '../../domain/intakes/intake-repository.js';
import { findScheduleReminderDetail } from './find-schedule-reminder-detail.js';
import { reconcileScheduleReminders } from './reconcile-schedule-reminders.js';

const medication: Product = {
  id: 'medication', name: 'Medicamento ficticio', productType: 'medication',
  presentation: 'Ficticia', concentration: null, notes: null, cimaNregistro: null, active: true,
};
const supplement: Product = {
  ...medication, id: 'supplement', name: 'Suplemento ficticio', productType: 'supplement',
};
const first: Schedule = {
  id: 'first', productId: medication.id, doseAmount: '2', doseUnit: 'unidades QA',
  scheduleKind: 'temporary', cyclePattern: null,
  times: ['09:00', '10:00'], frequency: 'daily', weekdays: [],
  startDate: '2026-12-10', endDate: '2026-12-11', status: 'active',
};
const second: Schedule = { ...first, id: 'second', productId: supplement.id, times: ['09:00'] };

function setup() {
  const rows = new Map([[first.id, first], [second.id, second]]);
  const schedules: ScheduleRepository = {
    async findAll() { return [...rows.values()]; },
    async findById(id) { return rows.get(id) ?? null; },
    async save(schedule) { rows.set(schedule.id, schedule); },
    async deleteById(id) { rows.delete(id); },
  };
  const inventory: ScheduleReminder[] = [];
  const postponedInventory = new Map<string, PostponedScheduleReminder>();
  const intakeRows = new Map<string, Intake>();
  const postponements = createFakePostponementRepository();
  const intakeKey = (key: IntakeOccurrenceKey) => `${key.scheduleId}/${key.plannedDate}/${key.plannedTime}`;
  let display: ScheduleReminderPermission = 'granted';
  let exact = false;
  const notifications = {
    platform: () => 'android',
    requestPermission: vi.fn(async () => { display = 'granted'; return 'granted' as const; }),
    checkPermission: async () => display,
    checkExactPermission: async () => exact ? 'granted' : 'denied',
    schedule: async () => undefined,
    pendingIds: async () => [],
    cancel: async () => undefined,
    listScheduleReminders: async () => [...inventory],
    scheduleReminder: vi.fn<ScheduleReminderScheduler['scheduleReminder']>(async (reminder) => {
      inventory.push(reminder);
    }),
    cancelScheduleReminder: vi.fn<ScheduleReminderScheduler['cancelScheduleReminder']>(async (slot) => {
      const index = inventory.findIndex((entry) => entry.scheduleId === slot.scheduleId && entry.time === slot.time);
      if (index >= 0) inventory.splice(index, 1);
    }),
    listPostponedReminders: async () => [...postponedInventory.values()],
    schedulePostponedReminder: vi.fn<ScheduleReminderScheduler['schedulePostponedReminder']>(async (reminder) => {
      postponedInventory.set(intakeKey(reminder), reminder);
    }),
    cancelPostponedReminder: vi.fn<ScheduleReminderScheduler['cancelPostponedReminder']>(async (key) => {
      postponedInventory.delete(intakeKey(key));
    }),
    listenForReminderOpen: async () => async () => undefined,
  } satisfies ScheduleReminderScheduler;
  const deps = {
    consent: createFakeConsentRepository(grantedConsent(PRIVACY_PURPOSE_VERSION)),
    products: createFakeProductRepository([medication, supplement]),
    schedules,
    intakeSchedules: {
      async findAll(): Promise<IntakeScheduleRecord[]> { return []; },
      async findVersionsByScheduleId(_id: string): Promise<IntakeScheduleRecord[]> { return []; },
    },
    intakes: {
      async findByKey(key: IntakeOccurrenceKey) { return intakeRows.get(intakeKey(key)) ?? null; },
      async findReminderKey() { return null; },
      async findByDate() { return []; },
      async findHistory() { return []; },
      async save() {},
      async saveMany() {},
      async deleteByKey(key: IntakeOccurrenceKey) { intakeRows.delete(intakeKey(key)); },
    },
    postponements,
    notifications,
    clock: () => new Date(2026, 11, 10, 8),
  };
  const slots = () => inventory.map(({ scheduleId, time }) => [scheduleId, time]).sort();
  return {
    deps, inventory, slots, notifications, postponements, postponedInventory, intakeRows,
    setDisplay: (value: ScheduleReminderPermission) => { display = value; },
    setExact: (value: boolean) => { exact = value; },
    reconcile: (options?: { requestPermission?: boolean }) => reconcileScheduleReminders(deps, options),
  };
}

describe('recordatorios de pautas', () => {
  it('en iOS responde no soportado y no pide permiso', async () => {
    const { deps, notifications } = setup();
    const iosNotifications = { ...notifications, platform: () => 'ios' as const };
    const result = await reconcileScheduleReminders(
      { ...deps, notifications: iosNotifications },
      { requestPermission: true },
    );

    expect(result).toEqual({ ok: true, value: { availability: 'unsupported' } });
    expect(notifications.requestPermission).not.toHaveBeenCalled();
    expect(notifications.scheduleReminder).not.toHaveBeenCalled();
  });

  it('conserva horarios simultáneos de pautas distintas, sin duplicarlos al reconciliar', async () => {
    const { reconcile, slots, inventory, notifications } = setup();

    expect(await reconcile()).toEqual({ ok: true, value: { availability: 'enabled', exact: false } });
    await reconcile();

    expect(slots()).toEqual([['first', '09:00'], ['first', '10:00'], ['second', '09:00']]);
    expect(notifications.scheduleReminder).toHaveBeenCalledTimes(3);
    expect(inventory[0]).toEqual({
      scheduleId: 'first', time: '09:00', scheduleKind: 'temporary', cyclePattern: null,
      frequency: 'daily', weekdays: [],
      startDate: '2026-12-10', endDate: '2026-12-11',
    });
  });

  it('conserva avisos tardíos al editar una temporal que termina hoy sin finalización explícita', async () => {
    const { deps, reconcile, slots } = setup();
    const today = '2026-12-10';
    const temporaryEndToday: Schedule = {
      id: 'temp-today',
      productId: medication.id,
      doseAmount: '1',
      doseUnit: 'unidad',
      scheduleKind: 'temporary',
      cyclePattern: null,
      times: ['09:00', '20:00'],
      frequency: 'daily',
      weekdays: [],
      startDate: today,
      endDate: today,
      status: 'active',
    };
    await deps.schedules.save(temporaryEndToday);
    const closedByEdit: IntakeScheduleRecord = {
      schedule: { ...temporaryEndToday, endDate: '2026-12-11' },
      snapshot: {
        productId: medication.id,
        productName: medication.name,
        doseAmount: '1',
        doseUnit: 'unidad',
      },
      knownFrom: '2026-12-09',
      validity: [{ from: '2026-12-09', through: today, throughInstant: `${today}T07:00:00.000Z` }],
    };
    const currentVersion: IntakeScheduleRecord = {
      schedule: temporaryEndToday,
      snapshot: closedByEdit.snapshot,
      knownFrom: today,
      validity: [{ from: today, through: null }],
    };
    deps.intakeSchedules.findVersionsByScheduleId = async (id: string): Promise<IntakeScheduleRecord[]> =>
      (id === 'temp-today' ? [closedByEdit, currentVersion] : []);

    await reconcile();
    expect(slots().filter(([id]) => id === 'temp-today')).toEqual([
      ['temp-today', '09:00'],
      ['temp-today', '20:00'],
    ]);
  });

  it('no programa avisos para pautas a demanda y persiste el patrón en cíclicas', async () => {
    const { deps, reconcile, slots, inventory } = setup();
    const asNeeded: Schedule = {
      ...first,
      id: 'as-needed',
      scheduleKind: 'as_needed',
      times: [],
      frequency: 'daily',
      endDate: null,
    };
    const cyclic: Schedule = {
      ...first,
      id: 'cyclic',
      scheduleKind: 'cyclic',
      cyclePattern: { type: 'on_off', onDays: 2, offDays: 1 },
      times: ['09:00'],
      endDate: '2026-12-13',
    };
    await deps.schedules.save(asNeeded);
    await deps.schedules.save(cyclic);
    await reconcile();
    expect(slots().filter(([id]) => id === 'as-needed')).toEqual([]);
    expect(inventory.find((entry) => entry.scheduleId === 'cyclic')).toMatchObject({
      scheduleKind: 'cyclic',
      cyclePattern: { type: 'on_off', onDays: 2, offDays: 1 },
    });
  });

  it('reemplaza horarios y reglas, cancela al pausar y rearma al reanudar', async () => {
    const { deps, reconcile, slots, inventory } = setup();
    await reconcile();

    const edited: Schedule = { ...first, times: ['09:00', '11:00'], endDate: '2026-12-12' };
    await deps.schedules.save(edited);
    await reconcile();
    expect(slots()).toEqual([['first', '09:00'], ['first', '11:00'], ['second', '09:00']]);
    expect(inventory.filter(({ scheduleId }) => scheduleId === first.id)).toEqual([
      expect.objectContaining({ endDate: edited.endDate }),
      expect.objectContaining({ endDate: edited.endDate }),
    ]);

    await deps.schedules.save({ ...edited, status: 'paused' });
    await reconcile();
    expect(slots()).toEqual([['second', '09:00']]);

    await deps.schedules.save(edited);
    await reconcile();
    expect(slots()).toEqual([['first', '09:00'], ['first', '11:00'], ['second', '09:00']]);

    await deps.schedules.deleteById(first.id);
    await reconcile();
    expect(slots()).toEqual([['second', '09:00']]);
  });

  it('cancela las pautas de un producto inactivo o eliminado', async () => {
    const { deps, reconcile, slots } = setup();
    await reconcile();
    await deps.products.save({ ...medication, active: false });
    await reconcile();
    expect(slots()).toEqual([['second', '09:00']]);

    await deps.products.deleteById(supplement.id);
    await reconcile();
    expect(slots()).toEqual([]);
  });

  it('reconcilia al recuperar permiso y solo solicita el permiso a petición explícita', async () => {
    const { setDisplay, reconcile, slots, notifications } = setup();
    setDisplay('prompt');
    expect(await reconcile()).toEqual({ ok: true, value: { availability: 'prompt' } });
    expect(notifications.requestPermission).not.toHaveBeenCalled();
    expect(slots()).toEqual([]);

    expect(await reconcile({ requestPermission: true })).toEqual({
      ok: true, value: { availability: 'enabled', exact: false },
    });
    expect(notifications.requestPermission).toHaveBeenCalledTimes(1);
    expect(slots()).toHaveLength(3);

    setDisplay('denied');
    expect(await reconcile({ requestPermission: true })).toEqual({ ok: true, value: { availability: 'denied' } });
    expect(notifications.requestPermission).toHaveBeenCalledTimes(1);
    expect(slots()).toEqual([]);

    setDisplay('granted');
    await reconcile();
    expect(slots()).toHaveLength(3);
  });

  it('reintenta una programación fallida conservando los horarios programados con éxito', async () => {
    const { reconcile, slots, notifications } = setup();
    notifications.scheduleReminder.mockRejectedValueOnce(new Error('fallo de programación'));

    expect(await reconcile()).toMatchObject({ ok: false, code: 'technical.unexpected' });
    expect(slots()).toEqual([['first', '10:00'], ['second', '09:00']]);

    expect(await reconcile()).toMatchObject({ ok: true });
    expect(slots()).toEqual([['first', '09:00'], ['first', '10:00'], ['second', '09:00']]);
  });

  it('refresca la precisión del permiso sin duplicar la programación', async () => {
    const { reconcile, setExact, notifications } = setup();
    expect(await reconcile()).toEqual({ ok: true, value: { availability: 'enabled', exact: false } });

    setExact(true);
    expect(await reconcile()).toEqual({ ok: true, value: { availability: 'enabled', exact: true } });
    expect(notifications.scheduleReminder).toHaveBeenCalledTimes(3);
  });

  it('retira una regla vencida aunque siga presente en el inventario', async () => {
    const { deps, reconcile, slots } = setup();
    await reconcile();

    deps.clock = () => new Date(2026, 11, 12, 8);

    expect(await reconcile()).toMatchObject({ ok: true });
    expect(slots()).toEqual([]);
    expect(await findScheduleReminderDetail(deps, first.id)).toMatchObject({ ok: false });
  });

  it('reintenta una cancelación fallida sin programar el reemplazo prematuramente', async () => {
    const { deps, reconcile, slots, notifications } = setup();
    await reconcile();
    await deps.schedules.save({ ...first, times: ['11:00'] });
    notifications.cancelScheduleReminder.mockRejectedValueOnce(new Error('fallo al cancelar'));

    expect(await reconcile()).toMatchObject({ ok: false, code: 'technical.unexpected' });
    expect(slots()).toEqual([['first', '09:00'], ['second', '09:00']]);

    expect(await reconcile()).toMatchObject({ ok: true });
    expect(slots()).toEqual([['first', '11:00'], ['second', '09:00']]);
  });

  it.each(['retirada', 'borrado'])('cancela avisos y protege el detalle tras %s de consentimiento', async (action) => {
    const { deps, reconcile, slots } = setup();
    await reconcile();
    deps.consent.current = action === 'borrado'
      ? null
      : { ...grantedConsent(PRIVACY_PURPOSE_VERSION), withdrawnAt: '2026-12-10T07:00:00.000Z' };

    expect(await reconcile()).toEqual({ ok: true, value: { availability: 'consent-required' } });
    expect(slots()).toEqual([]);
    expect(await findScheduleReminderDetail(deps, first.id)).toMatchObject({ ok: false, code: 'consent.required' });
  });

  it('programa aplazamientos válidos, limpia caducados y cancela los de pautas inválidas', async () => {
    const { reconcile, postponements, postponedInventory, intakeRows, deps, notifications } = setup();
    const occurrence: Intake = {
      scheduleId: first.id,
      plannedDate: '2026-12-10',
      plannedTime: '09:00',
      occurrenceSeq: 0,
      plannedAt: '2026-12-10T09:00:00.000Z',
      actualAt: null,
      status: 'pending',
      productId: medication.id,
      productName: medication.name,
      doseAmount: first.doseAmount,
      doseUnit: first.doseUnit,
      intakeOrigin: 'scheduled',
      scheduleKindAtRecord: 'temporary',
    };
    intakeRows.set(`${occurrence.scheduleId}/${occurrence.plannedDate}/${occurrence.plannedTime}`, occurrence);
    await postponements.save({ ...occurrence, postponedUntil: '2026-12-10T10:15:00.000Z' });
    await postponements.save({
      scheduleId: second.id,
      plannedDate: '2026-12-10',
      plannedTime: '09:00',
      postponedUntil: '2026-12-10T07:00:00.000Z',
    });

    expect(await reconcile()).toMatchObject({ ok: true });
    expect([...postponedInventory.values()]).toEqual([
      expect.objectContaining({ scheduleId: first.id, postponedUntil: '2026-12-10T10:15:00.000Z' }),
    ]);
    expect(postponements.items).toHaveLength(1);

    await postponements.save({ ...occurrence, postponedUntil: '2026-12-10T10:30:00.000Z' });
    const beforeReplace = [...postponements.items];
    expect(await reconcile()).toMatchObject({ ok: true });
    expect(notifications.schedulePostponedReminder).toHaveBeenCalledTimes(2);
    expect(notifications.cancelPostponedReminder).toHaveBeenCalled();
    expect(postponements.items).toEqual(beforeReplace);
    expect([...postponedInventory.values()]).toEqual([
      expect.objectContaining({ postponedUntil: '2026-12-10T10:30:00.000Z' }),
    ]);

    await deps.schedules.save({ ...first, status: 'paused' });
    expect(await reconcile()).toMatchObject({ ok: true });
    expect(postponedInventory.size).toBe(0);
    expect(postponements.items).toHaveLength(0);
  });

  it('consulta los datos actuales al abrir un aviso y protege detalles posteriores a la baja', async () => {
    const { deps } = setup();
    await deps.schedules.save({ ...first, doseAmount: '3,5', doseUnit: 'medidas QA' });
    await deps.products.save({ ...medication, name: 'Nombre actualizado QA' });
    expect(await findScheduleReminderDetail(deps, first.id)).toEqual({
      ok: true, value: { productName: 'Nombre actualizado QA', doseAmount: '3,5', doseUnit: 'medidas QA' },
    });

    await deps.products.save({ ...medication, active: false });
    expect(await findScheduleReminderDetail(deps, first.id)).toMatchObject({ ok: false });
    await deps.schedules.deleteById(second.id);
    expect(await findScheduleReminderDetail(deps, second.id)).toMatchObject({ ok: false });
  });
});
