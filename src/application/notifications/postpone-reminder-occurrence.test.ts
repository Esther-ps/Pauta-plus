import { describe, expect, it, vi } from 'vitest';
import type { Intake, IntakeOccurrenceKey } from '../../domain/intakes/intake.js';
import type { PostponedScheduleReminder, ScheduleReminderScheduler } from '../../domain/notifications/notification-scheduler.js';
import type { Product } from '../../domain/products/product.js';
import type { Schedule } from '../../domain/schedules/schedule.js';
import type { ScheduleRepository } from '../../domain/schedules/schedule-repository.js';
import { PRIVACY_PURPOSE_VERSION } from '../consent/privacy-purpose.js';
import {
  createFakeConsentRepository,
  createFakePostponementRepository,
  createFakeProductRepository,
  grantedConsent,
} from '../products/test-fakes.js';
import { postponeReminderOccurrence } from './postpone-reminder-occurrence.js';

const product: Product = {
  id: 'product-demo',
  name: 'Producto ficticio',
  productType: 'medication',
  presentation: 'Ficticia',
  concentration: null,
  notes: null,
  cimaNregistro: null,
  active: true,
};
const schedule: Schedule = {
  id: 'schedule-demo',
  productId: product.id,
  doseAmount: '1',
  doseUnit: 'unidad',
  scheduleKind: 'continuous',
  cyclePattern: null,
  times: ['08:00'],
  frequency: 'daily',
  weekdays: [],
  startDate: '2026-03-01',
  endDate: null,
  status: 'active',
};

function setup(platform: 'android' | 'web' | 'ios' = 'android') {
  const postponements = createFakePostponementRepository();
  const postponedInventory = new Map<string, PostponedScheduleReminder>();
  const intakeRows = new Map<string, Intake>();
  const keyOf = (occurrence: { scheduleId: string; plannedDate: string; plannedTime: string }) =>
    `${occurrence.scheduleId}/${occurrence.plannedDate}/${occurrence.plannedTime}`;
  const schedules: ScheduleRepository = {
    async findAll() { return [schedule]; },
    async findById(id) { return id === schedule.id ? schedule : null; },
    async save() {},
    async deleteById() {},
  };
  const notifications = {
    platform: () => platform,
    requestPermission: async () => 'granted' as const,
    checkPermission: async () => 'granted' as const,
    checkExactPermission: async () => 'granted' as const,
    schedule: async () => undefined,
    pendingIds: async () => [],
    cancel: async () => undefined,
    listScheduleReminders: async () => [],
    scheduleReminder: vi.fn<ScheduleReminderScheduler['scheduleReminder']>(async () => undefined),
    cancelScheduleReminder: async () => undefined,
    listPostponedReminders: async () => [...postponedInventory.values()],
    schedulePostponedReminder: vi.fn<ScheduleReminderScheduler['schedulePostponedReminder']>(async (reminder) => {
      postponedInventory.set(keyOf(reminder), reminder);
    }),
    cancelPostponedReminder: async (key) => { postponedInventory.delete(keyOf(key)); },
    listenForReminderOpen: async () => async () => undefined,
    dismissPautaNotifications: async () => undefined,
    scheduleLimitReached: () => false,
  } satisfies ScheduleReminderScheduler;
  const deps = {
    consent: createFakeConsentRepository(grantedConsent(PRIVACY_PURPOSE_VERSION)),
    products: createFakeProductRepository([product]),
    schedules,
    intakeSchedules: { async findAll() { return []; }, async findVersionsByScheduleId() { return []; } },
    intakes: {
      async findByKey(key: IntakeOccurrenceKey) { return intakeRows.get(keyOf(key)) ?? null; },
      async findReminderKey() { return null; },
      async findByDate() { return []; },
      async findHistory() { return []; },
      async save() {},
      async saveMany() {},
      async deleteByKey(key: IntakeOccurrenceKey) { intakeRows.delete(keyOf(key)); },
    },
    postponements,
    notifications,
    clock: () => new Date('2026-03-02T08:00:00.000Z'),
  };
  return { deps, postponements, postponedInventory, intakeRows };
}

describe('postpone reminder occurrence', () => {
  it('reemplaza el aplazamiento y programa el aviso aplazado', async () => {
    const { deps, postponements, postponedInventory, intakeRows } = setup();
    const occurrence: Intake = {
      scheduleId: schedule.id,
      plannedDate: '2026-03-02',
      plannedTime: '08:00',
      occurrenceSeq: 0,
      plannedAt: '2026-03-02T08:00:00.000Z',
      actualAt: null,
      status: 'pending',
      productId: product.id,
      productName: product.name,
      doseAmount: schedule.doseAmount,
      doseUnit: schedule.doseUnit,
      intakeOrigin: 'scheduled',
      scheduleKindAtRecord: 'continuous',
    };
    intakeRows.set(`${occurrence.scheduleId}/${occurrence.plannedDate}/${occurrence.plannedTime}`, occurrence);

    const first = await postponeReminderOccurrence(deps, { ...occurrence, intervalMinutes: 5 });
    const second = await postponeReminderOccurrence(deps, { ...occurrence, intervalMinutes: 15 });

    expect(first).toMatchObject({ ok: true, value: { postponedUntil: '2026-03-02T08:05:00.000Z' } });
    expect(second).toMatchObject({ ok: true, value: { postponedUntil: '2026-03-02T08:15:00.000Z' } });
    expect(postponements.items).toHaveLength(1);
    expect([...postponedInventory.values()]).toEqual([
      expect.objectContaining({ postponedUntil: '2026-03-02T08:15:00.000Z' }),
    ]);
  });

  it('no aplaza el aviso antes de la hora prevista original', async () => {
    const { deps, intakeRows } = setup();
    const occurrence: Intake = {
      scheduleId: schedule.id,
      plannedDate: '2026-03-02',
      plannedTime: '08:00',
      occurrenceSeq: 0,
      plannedAt: '2026-03-02T08:00:00.000Z',
      actualAt: null,
      status: 'pending',
      productId: product.id,
      productName: product.name,
      doseAmount: schedule.doseAmount,
      doseUnit: schedule.doseUnit,
      intakeOrigin: 'scheduled',
      scheduleKindAtRecord: 'continuous',
    };
    intakeRows.set(`${occurrence.scheduleId}/${occurrence.plannedDate}/${occurrence.plannedTime}`, occurrence);
    deps.clock = () => new Date('2026-03-02T07:00:00.000Z');

    expect(await postponeReminderOccurrence(deps, { ...occurrence, intervalMinutes: 5 })).toMatchObject({
      ok: true,
      value: { postponedUntil: '2026-03-02T08:00:00.000Z' },
    });
  });

  it('aplaza una toma en iOS con un intervalo permitido', async () => {
    const { deps, intakeRows, postponedInventory } = setup('ios');
    const occurrence: Intake = {
      scheduleId: schedule.id,
      plannedDate: '2026-03-02',
      plannedTime: '08:00',
      occurrenceSeq: 0,
      plannedAt: '2026-03-02T08:00:00.000Z',
      actualAt: null,
      status: 'pending',
      productId: product.id,
      productName: product.name,
      doseAmount: schedule.doseAmount,
      doseUnit: schedule.doseUnit,
      intakeOrigin: 'scheduled',
      scheduleKindAtRecord: 'continuous',
    };
    const key = `${occurrence.scheduleId}/${occurrence.plannedDate}/${occurrence.plannedTime}`;
    intakeRows.set(key, occurrence);

    for (const intervalMinutes of [5, 10, 15, 30] as const) {
      expect(await postponeReminderOccurrence(deps, { ...occurrence, intervalMinutes })).toMatchObject({
        ok: true,
        value: { postponedUntil: `2026-03-02T08:${String(intervalMinutes).padStart(2, '0')}:00.000Z` },
      });
    }

    expect([...postponedInventory.values()]).toEqual([
      expect.objectContaining({ postponedUntil: '2026-03-02T08:30:00.000Z' }),
    ]);
    expect(intakeRows.get(key)).toMatchObject({
      status: 'pending',
      plannedAt: '2026-03-02T08:00:00.000Z',
      plannedTime: '08:00',
    });
    expect(deps.notifications.schedulePostponedReminder).toHaveBeenCalledTimes(4);
  });

  it('no confirma el aplazamiento de iOS si el aviso no queda programado', async () => {
    const { deps, postponements, postponedInventory, intakeRows } = setup('ios');
    const occurrence: Intake = {
      scheduleId: schedule.id,
      plannedDate: '2026-03-02',
      plannedTime: '08:00',
      occurrenceSeq: 0,
      plannedAt: '2026-03-02T08:00:00.000Z',
      actualAt: null,
      status: 'pending',
      productId: product.id,
      productName: product.name,
      doseAmount: schedule.doseAmount,
      doseUnit: schedule.doseUnit,
      intakeOrigin: 'scheduled',
      scheduleKindAtRecord: 'continuous',
    };
    intakeRows.set(`${occurrence.scheduleId}/${occurrence.plannedDate}/${occurrence.plannedTime}`, occurrence);
    deps.notifications.schedulePostponedReminder = vi.fn(async () => undefined);

    expect(await postponeReminderOccurrence(deps, { ...occurrence, intervalMinutes: 10 })).toMatchObject({
      ok: false,
      code: 'technical.unexpected',
    });
    expect(postponements.items).toEqual([]);
    expect([...postponedInventory.values()]).toEqual([]);
  });

  it('rechaza intervalos inválidos, tomas no pendientes y el navegador', async () => {
    const { deps, intakeRows } = setup();
    const key = { scheduleId: schedule.id, plannedDate: '2026-03-02', plannedTime: '08:00' };
    intakeRows.set(`${key.scheduleId}/${key.plannedDate}/${key.plannedTime}`, {
      ...key,
      occurrenceSeq: 0,
      plannedAt: '2026-03-02T08:00:00.000Z',
      actualAt: '2026-03-02T08:10:00.000Z',
      status: 'taken',
      productId: product.id,
      productName: product.name,
      doseAmount: schedule.doseAmount,
      doseUnit: schedule.doseUnit,
      intakeOrigin: 'scheduled',
      scheduleKindAtRecord: 'continuous',
    });

    expect(await postponeReminderOccurrence(deps, { ...key, intervalMinutes: 7 })).toMatchObject({
      code: 'reminder.postpone_interval_invalid',
    });
    expect(await postponeReminderOccurrence(deps, { ...key, intervalMinutes: 10 })).toMatchObject({
      code: 'reminder.postpone_not_allowed',
    });

    const web = setup('web');
    expect(await postponeReminderOccurrence(web.deps, { ...key, intervalMinutes: 10 })).toMatchObject({
      code: 'notification.unavailable',
    });

    const ios = setup('ios');
    expect(await postponeReminderOccurrence(ios.deps, { ...key, intervalMinutes: 7 })).toMatchObject({
      code: 'reminder.postpone_interval_invalid',
    });
    ios.intakeRows.set(`${key.scheduleId}/${key.plannedDate}/${key.plannedTime}`, {
      ...key,
      occurrenceSeq: 0,
      plannedAt: '2026-03-02T08:00:00.000Z',
      actualAt: '2026-03-02T08:10:00.000Z',
      status: 'taken',
      productId: product.id,
      productName: product.name,
      doseAmount: schedule.doseAmount,
      doseUnit: schedule.doseUnit,
      intakeOrigin: 'scheduled',
      scheduleKindAtRecord: 'continuous',
    });
    expect(await postponeReminderOccurrence(ios.deps, { ...key, intervalMinutes: 10 })).toMatchObject({
      code: 'reminder.postpone_not_allowed',
    });
  });

  it('rechaza aplazar fuera de Android e iOS', async () => {
    const web = setup('web');
    expect(await postponeReminderOccurrence(web.deps, {
      scheduleId: schedule.id,
      plannedDate: '2026-03-02',
      plannedTime: '08:00',
      intervalMinutes: 10,
    })).toMatchObject({ code: 'notification.unavailable' });
    expect(web.deps.notifications.schedulePostponedReminder).not.toHaveBeenCalled();
    expect(web.deps.notifications.scheduleReminder).not.toHaveBeenCalled();
  });
});