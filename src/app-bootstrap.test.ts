import { describe, expect, it, vi } from 'vitest';
import { createAppRootProps, scanEvaluationImagesEnabledForPlatform } from './app-bootstrap.js';
import { PRIVACY_PURPOSE_VERSION } from './application/consent/privacy-purpose.js';
import {
  createFakeConsentRepository,
  createFakePostponementRepository,
  createFakeProductRepository,
  createFakeWiper,
  grantedConsent,
} from './application/products/test-fakes.js';
import type { ScheduleReminder, ScheduleReminderScheduler } from './domain/notifications/notification-scheduler.js';
import type { Product } from './domain/products/product.js';
import type { Schedule, ScheduleFieldInput } from './domain/schedules/schedule.js';
import type { ScheduleRepository } from './domain/schedules/schedule-repository.js';
import type { OptionalConsentRepository } from './domain/consent/optional-consent-repository.js';
import type { IntakeRepository, IntakeScheduleSource } from './domain/intakes/intake-repository.js';

let nativeScheduler: ScheduleReminderScheduler;
vi.mock('./infrastructure/notifications/capacitor-notification-scheduler.js', () => ({
  createCapacitorNotificationScheduler: () => nativeScheduler,
}));

const product: Product = {
  id: 'test-product', name: 'Producto ficticio', productType: 'medication',
  presentation: 'Ficticia', concentration: null, notes: null, cimaNregistro: null, active: true,
};
const fields: ScheduleFieldInput = {
  productId: product.id, doseAmount: '2', doseUnit: 'unidades QA',
  times: ['09:00'], frequency: 'daily', startDate: `${new Date().getFullYear() + 1}-01-01`,
};

function setup(platform: 'android' | 'ios' | 'web' = 'android') {
  const rows = new Map<string, Schedule>();
  const schedules: ScheduleRepository = {
    async findAll() { return [...rows.values()]; },
    async findById(id) { return rows.get(id) ?? null; },
    async save(schedule) { rows.set(schedule.id, schedule); },
    async deleteById(id) { rows.delete(id); },
  };
  const consent = createFakeConsentRepository(grantedConsent(PRIVACY_PURPOSE_VERSION));
  const optionalConsent: OptionalConsentRepository = {
    async save() {},
    async findByPurpose() { return null; },
  };
  const products = createFakeProductRepository([product]);
  const intakes: IntakeRepository = {
    async findByKey() { return null; }, async findByDate() { return []; }, async findHistory() { return []; },
    async save() {}, async saveMany() {}, async deleteByKey() {},
  };
  const intakeSchedules: IntakeScheduleSource = { async findAll() { return []; }, async findVersionsByScheduleId() { return []; } };
  const wiper = createFakeWiper(() => {
    rows.clear();
    consent.current = null;
    products.items.length = 0;
  });
  const reminders = new Map<string, ScheduleReminder>();
  const postponed = new Map<string, { scheduleId: string; plannedDate: string; plannedTime: string; postponedUntil: string }>();
  const notifications = {
    platform: () => platform,
    requestPermission: async () => 'granted',
    checkPermission: async () => 'granted',
    checkExactPermission: async () => 'granted',
    schedule: async () => undefined,
    pendingIds: async () => [],
    cancel: async () => undefined,
    listScheduleReminders: async () => [...reminders.values()],
    scheduleReminder: vi.fn<ScheduleReminderScheduler['scheduleReminder']>(async (reminder) => {
      reminders.set(`${reminder.scheduleId}/${reminder.time}`, reminder);
    }),
    cancelScheduleReminder: async (reminder) => { reminders.delete(`${reminder.scheduleId}/${reminder.time}`); },
    listPostponedReminders: async () => [...postponed.values()],
    schedulePostponedReminder: async (reminder) => {
      postponed.set(`${reminder.scheduleId}/${reminder.plannedDate}/${reminder.plannedTime}`, reminder);
    },
    cancelPostponedReminder: async (key) => {
      postponed.delete(`${key.scheduleId}/${key.plannedDate}/${key.plannedTime}`);
    },
    listenForReminderOpen: async () => async () => undefined,
    dismissPautaNotifications: async () => undefined,
    scheduleLimitReached: () => false,
  } satisfies ScheduleReminderScheduler;
  nativeScheduler = notifications;
  const postponements = createFakePostponementRepository();
  const app = createAppRootProps({
    products, schedules, consent, optionalConsent, intakes, intakeSchedules, postponements, wiper,
    reminderOpenings: {
      async save() {},
      async list() { return []; },
      async deleteOccurrence() {},
      async deleteSlot() {},
      async deleteByNotificationId() {},
      async deleteAll() {},
    },
    close: async () => undefined,
  });

  async function register() {
    const result = await app.onRegisterSchedule(fields);
    if (!result.ok) throw new Error(result.code);
    return result.value.id;
  }

  return { app, register, reminders, postponed, notifications, consent };
}

describe('mutaciones y recordatorios de pauta+', () => {
  it('pide la finalidad vigente tras actualizar y recupera las pautas al aceptarla', async () => {
    const { app, register, reminders, consent } = setup();
    const id = await register();
    consent.current = grantedConsent('privacy-v1');

    expect(await app.onFindConsentStatus()).toMatchObject({ ok: true, value: { granted: false, purposeVersion: 'privacy-v1' } });
    expect(await app.onFindReminderDetail(id)).toMatchObject({ ok: false, code: 'consent.required' });
    await app.onRefreshReminders();
    expect(reminders.size).toBe(0);
    expect(consent.current).toMatchObject({ purposeVersion: 'privacy-v1', withdrawnAt: null });

    expect(await app.onGrantConsent()).toMatchObject({ ok: true, value: { granted: true, purposeVersion: PRIVACY_PURPOSE_VERSION } });
    expect(await app.onFindSchedules()).toMatchObject({ ok: true, value: [{ id }] });
    expect([...reminders.keys()]).toEqual([`${id}/09:00`]);
  });

  it('apaga la imagen de evaluación en iOS y la conserva en Android si el build la pide', () => {
    expect(scanEvaluationImagesEnabledForPlatform('ios', true)).toBe(false);
    expect(scanEvaluationImagesEnabledForPlatform('android', true)).toBe(true);
    expect(scanEvaluationImagesEnabledForPlatform('android', false)).toBe(false);
  });

  it('ofrece posponer el aviso en iOS y no en el navegador', () => {
    expect(setup('ios').app.reminderPostponeAvailable).toBe(true);
    expect(setup('ios').app.notificationPlatform).toBe('ios');
    expect(setup('web').app.reminderPostponeAvailable).toBe(false);
    expect(setup('android').app.reminderPostponeAvailable).toBe(true);
  });

  it('reconcilia al guardar, editar, pausar, reanudar y eliminar una pauta', async () => {
    const { app, register, reminders } = setup();
    const id = await register();
    expect([...reminders.keys()]).toEqual([`${id}/09:00`]);

    await app.onEditSchedule({ ...fields, id, times: ['10:00'] });
    expect([...reminders.keys()]).toEqual([`${id}/10:00`]);

    await app.onPauseSchedule({ id });
    expect(reminders.size).toBe(0);

    await app.onResumeSchedule({ id });
    expect([...reminders.keys()]).toEqual([`${id}/10:00`]);

    await app.onDeleteSchedule({ id });
    expect(reminders.size).toBe(0);
  });

  it.each(['desactivación', 'eliminación'])('cancela desde la %s del producto', async (action) => {
    const { app, register, reminders } = setup();
    await register();
    const result = action === 'desactivación'
      ? await app.onDeactivateProduct({ id: product.id })
      : await app.onDeleteProduct({ id: product.id });

    expect(result.ok).toBe(true);
    expect(reminders.size).toBe(0);
  });

  it.each(['retirada', 'borrado'])('cancela desde la acción de %s y bloquea enlaces antiguos', async (action) => {
    const { app, register, reminders } = setup();
    const id = await register();
    const result = action === 'retirada' ? await app.onWithdrawConsent() : await app.onWipeLocalData();

    expect(result.ok).toBe(true);
    expect(reminders.size).toBe(0);
    expect(await app.onFindReminderDetail(id)).toMatchObject({ ok: false, code: 'consent.required' });
  });

  it('serializa las mutaciones y la reconciliación durante un fallo de programación', async () => {
    const { app, register, reminders, notifications } = setup();
    const id = await register();
    notifications.scheduleReminder.mockRejectedValueOnce(new Error('fallo de programación'));

    const results = await Promise.all([
      app.onEditSchedule({ ...fields, id, times: ['10:00'] }),
      app.onRefreshReminders(),
      app.onPauseSchedule({ id }),
      app.onResumeSchedule({ id }),
      app.onRefreshReminders(),
    ]);

    expect(results.filter((result) => result !== undefined).every((result) => result.ok)).toBe(true);
    expect([...reminders.keys()]).toEqual([`${id}/10:00`]);
    expect(notifications.scheduleReminder).toHaveBeenCalledTimes(4);
  });

  it('no reconcilia cuando el registro de toma falla', async () => {
    const { app, notifications } = setup();
    notifications.scheduleReminder.mockClear();
    expect(
      await app.onRecordIntake?.({
        scheduleId: 'missing-schedule',
        plannedDate: '2026-01-01',
        plannedTime: '09:00',
        status: 'taken',
      }),
    ).toMatchObject({ ok: false });
    expect(notifications.scheduleReminder).not.toHaveBeenCalled();
  });
});
