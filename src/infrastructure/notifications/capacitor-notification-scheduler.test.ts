import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { ScheduleReminder } from '../../domain/notifications/notification-scheduler.js';
import type { ReminderOpeningRecord, ReminderOpeningStore } from './sqlite-reminder-opening-store.js';

type StoredNotification = {
  id: number;
  title: string;
  body: string;
  schedule?: { at?: Date };
  extra?: Record<string, unknown>;
};

const { getPlatform, schedulePlugin, cancelPlugin, getPending, getDelivered, removeDelivered, scheduleAndroid } =
  vi.hoisted(() => ({
    getPlatform: vi.fn(() => 'ios'),
    schedulePlugin: vi.fn(),
    cancelPlugin: vi.fn(),
    getPending: vi.fn(),
    getDelivered: vi.fn(),
    removeDelivered: vi.fn(),
    scheduleAndroid: vi.fn(),
  }));

vi.mock('@capacitor/core', () => ({
  Capacitor: { getPlatform: getPlatform },
  registerPlugin: () => ({
    scheduleReminder: scheduleAndroid,
    cancelReminder: vi.fn(),
    listReminders: vi.fn(async () => ({ reminders: [] })),
    listPostponedReminders: vi.fn(async () => ({ reminders: [] })),
    schedulePostponedReminder: vi.fn(),
    cancelPostponedReminder: vi.fn(),
    isDisplayEnabled: vi.fn(async () => ({ enabled: true })),
  }),
}));

vi.mock('@capacitor/local-notifications', () => ({
  LocalNotifications: {
    schedule: schedulePlugin,
    getPending,
    getDeliveredNotifications: getDelivered,
    removeDeliveredNotificationsById: removeDelivered,
    cancel: cancelPlugin,
    checkPermissions: vi.fn(async () => ({ display: 'granted' })),
    requestPermissions: vi.fn(),
    checkExactNotificationSetting: vi.fn(),
    addListener: vi.fn(async () => ({ remove: vi.fn() })),
  },
}));

import { LocalNotifications } from '@capacitor/local-notifications';
import {
  SCHEDULE_REMINDER_BODY,
  SCHEDULE_REMINDER_TITLE,
  createCapacitorNotificationScheduler,
  reminderNotificationId,
} from './capacitor-notification-scheduler.js';

const once: ScheduleReminder = {
  scheduleId: 'once',
  time: '09:00',
  scheduleKind: 'single_dose',
  cyclePattern: null,
  frequency: 'once',
  weekdays: [],
  startDate: '2026-12-10',
  endDate: null,
};

const morning: ScheduleReminder = {
  scheduleId: 'morning',
  time: '09:00',
  scheduleKind: 'temporary',
  cyclePattern: null,
  frequency: 'daily',
  weekdays: [],
  startDate: '2026-12-10',
  endDate: '2026-12-12',
};

const afternoon: ScheduleReminder = { ...morning, scheduleId: 'afternoon', time: '18:00' };
const later: ScheduleReminder = { ...once, scheduleId: 'later', startDate: '2026-12-20' };
const sooner: ScheduleReminder = { ...once, scheduleId: 'sooner', startDate: '2026-12-10' };

function memoryOpenings(onSave?: () => void) {
  const openings: ReminderOpeningRecord[] = [];
  const store: ReminderOpeningStore = {
    async save(record) {
      onSave?.();
      const index = openings.findIndex((item) =>
        item.occurrence.scheduleId === record.occurrence.scheduleId &&
        item.occurrence.plannedDate === record.occurrence.plannedDate &&
        item.occurrence.plannedTime === record.occurrence.plannedTime);
      if (index >= 0) openings[index] = record;
      else openings.push(record);
    },
    async list() { return [...openings]; },
    async deleteOccurrence(occurrence) {
      const index = openings.findIndex((item) =>
        item.occurrence.scheduleId === occurrence.scheduleId &&
        item.occurrence.plannedDate === occurrence.plannedDate &&
        item.occurrence.plannedTime === occurrence.plannedTime);
      if (index >= 0) openings.splice(index, 1);
    },
    async deleteSlot(slot) {
      for (let index = openings.length - 1; index >= 0; index -= 1) {
        if (openings[index].occurrence.scheduleId === slot.scheduleId && openings[index].occurrence.plannedTime === slot.time) {
          openings.splice(index, 1);
        }
      }
    },
    async deleteByNotificationId(notificationId) {
      const index = openings.findIndex((item) => item.notificationId === notificationId);
      if (index >= 0) openings.splice(index, 1);
    },
    async deleteAll() { openings.splice(0, openings.length); },
  };
  return { openings, store };
}

function setup(limit = 64) {
  const pending: StoredNotification[] = [];
  const delivered: StoredNotification[] = [];
  const { openings, store } = memoryOpenings();
  let now = new Date(2026, 11, 10, 8, 0, 0);
  schedulePlugin.mockImplementation(async (options: { notifications: StoredNotification[] }) => {
    const notification = options.notifications[0];
    if (pending.length >= limit) throw new Error('Unable to schedule the notification.');
    pending.push(notification);
    return { notifications: [{ id: notification.id }] };
  });
  getPending.mockImplementation(async () => ({ notifications: pending.map((item) => ({ ...item })) }));
  getDelivered.mockImplementation(async () => ({ notifications: delivered.map((item) => ({ ...item })) }));
  cancelPlugin.mockImplementation(async (options: { notifications: { id: number }[] }) => {
    const ids = new Set(options.notifications.map((item) => item.id));
    for (let index = pending.length - 1; index >= 0; index -= 1) {
      if (ids.has(pending[index].id)) pending.splice(index, 1);
    }
  });
  removeDelivered.mockImplementation(async (options: { ids: number[] }) => {
    const ids = new Set(options.ids);
    for (let index = delivered.length - 1; index >= 0; index -= 1) {
      if (ids.has(delivered[index].id)) delivered.splice(index, 1);
    }
  });
  const scheduler = createCapacitorNotificationScheduler({
    clock: () => now,
    openings: store,
    pendingCapacity: limit,
  });
  return {
    scheduler,
    pending,
    delivered,
    openings,
    setNow: (value: Date) => { now = value; },
  };
}

describe('adaptador de recordatorios en iOS', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    getPlatform.mockReturnValue('ios');
  });

  it('programa en iOS el título y el cuerpo genéricos y deja solo el token en el aviso', async () => {
    const { scheduler, pending, openings } = setup();
    await scheduler.scheduleReminder(once);

    expect(pending).toHaveLength(1);
    expect(pending[0]).toMatchObject({ title: SCHEDULE_REMINDER_TITLE, body: SCHEDULE_REMINDER_BODY });
    expect(pending[0].title).toBe('Recordatorio de pauta+');
    expect(pending[0].body).toBe('Abre la aplicación para consultar el detalle.');
    expect(pending[0].schedule).toEqual({ on: { year: 2026, month: 12, day: 10, hour: 9, minute: 0 } });
    expect(pending[0].schedule).not.toHaveProperty('at');
    expect(pending[0].schedule).not.toHaveProperty('every');
    const extra = pending[0].extra ?? {};
    expect(Object.keys(extra)).toEqual(['scheduleReminderToken']);
    expect(extra.scheduleReminderToken).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i,
    );
    expect(JSON.stringify(extra)).not.toMatch(/mg|dosis|comprimido|scheduleId|frequency/i);
    expect(openings.map((item) => item.token)).toEqual([extra.scheduleReminderToken]);
    expect(openings[0]).toMatchObject({
      kind: 'schedule',
      occurrence: { scheduleId: 'once', plannedDate: '2026-12-10', plannedTime: '09:00' },
      reminder: once,
    });
    expect(await scheduler.listScheduleReminders()).toEqual([once]);
  });

  it('programa primero las ocurrencias más próximas y se detiene al llenar la cola', async () => {
    const { scheduler, pending, openings } = setup(2);
    await expect(Promise.all([
      scheduler.scheduleReminder(afternoon),
      scheduler.scheduleReminder(morning),
    ])).rejects.toThrow('schedule-limit');

    expect(openings.map((item) => [
      item.occurrence.scheduleId,
      item.occurrence.plannedDate,
      item.occurrence.plannedTime,
    ])).toEqual([
      ['morning', '2026-12-10', '09:00'],
      ['afternoon', '2026-12-10', '18:00'],
    ]);
    expect(scheduler.scheduleLimitReached()).toBe(true);
    expect(new Set(pending.map((item) => item.id)).size).toBe(2);
  });

  it('sustituye el aviso más lejano cuando entra una ocurrencia más próxima', async () => {
    const { scheduler, pending, openings } = setup(1);
    await expect(Promise.all([
      scheduler.scheduleReminder(later),
      scheduler.scheduleReminder(sooner),
    ])).rejects.toThrow('schedule-limit');

    expect(pending).toHaveLength(1);
    expect(openings.map((item) => item.occurrence.scheduleId)).toEqual(['sooner']);
    expect(scheduler.scheduleLimitReached()).toBe(true);
    expect(pending.every((item) => item.schedule && !('at' in item.schedule))).toBe(true);
  });

  it('programa una diaria indefinida con el calendario y sin intervalo', async () => {
    const { scheduler, pending } = setup();
    const daily: ScheduleReminder = {
      ...once,
      scheduleId: 'daily',
      scheduleKind: 'continuous',
      frequency: 'daily',
      startDate: '2026-12-01',
    };
    await scheduler.scheduleReminder(daily);

    expect(pending).toHaveLength(1);
    expect(pending[0].schedule).toEqual({ on: { hour: 9, minute: 0 } });
    expect(JSON.stringify(pending[0].schedule)).not.toContain('at');
    expect(schedulePlugin).toHaveBeenCalledTimes(1);
  });

  it('no trata como tope un fallo técnico ni un schedule que no deja el aviso', async () => {
    const technical = setup();
    schedulePlugin.mockImplementation(async () => { throw new Error('plugin down'); });
    await expect(technical.scheduler.scheduleReminder(once)).rejects.toThrow('schedule-failed');
    expect(technical.scheduler.scheduleLimitReached()).toBe(false);

    const missing = setup();
    schedulePlugin.mockImplementation(async () => ({ notifications: [] }));
    await expect(missing.scheduler.scheduleReminder(once)).rejects.toThrow('schedule-failed');
    expect(missing.scheduler.scheduleLimitReached()).toBe(false);
  });

  it('no duplica al reabrir y sustituye el aviso vencido por el siguiente', async () => {
    const { scheduler, pending, openings, setNow } = setup();
    await scheduler.scheduleReminder(morning);
    const firstId = pending[0].id;
    expect(schedulePlugin).toHaveBeenCalledTimes(3);

    await scheduler.scheduleReminder(morning);
    expect(schedulePlugin).toHaveBeenCalledTimes(3);
    expect(pending.map((item) => item.id)).toContain(firstId);

    setNow(new Date(2026, 11, 10, 10, 0, 0));
    await scheduler.scheduleReminder(morning);
    expect(openings.some((item) => item.occurrence.plannedDate === '2026-12-10')).toBe(false);
    expect(openings.some((item) => item.occurrence.plannedDate === '2026-12-11' && item.occurrence.plannedTime === '09:00')).toBe(true);
    expect(pending[0].id).toBe(reminderNotificationId('schedule', 'morning', '2026-12-11', '09:00'));
  });

  it('sustituye el aviso de iOS del mismo horario', async () => {
    const { scheduler, pending, openings } = setup();
    await scheduler.scheduleReminder(morning);
    const firstIds = pending.map((item) => item.id);
    expect(firstIds.length).toBeGreaterThan(0);

    await scheduler.scheduleReminder(morning);
    expect(pending.map((item) => item.id)).toEqual(firstIds);

    await scheduler.cancelScheduleReminder({ scheduleId: morning.scheduleId, time: '09:00' });
    await scheduler.scheduleReminder({ ...morning, time: '11:00' });
    expect(openings.every((item) => item.slotTime === '11:00' && item.occurrence.plannedTime === '11:00')).toBe(true);
    expect(openings.some((item) => item.occurrence.plannedTime === '09:00')).toBe(false);
    const keys = openings.map((item) => `${item.occurrence.plannedDate}|${item.occurrence.plannedTime}`);
    expect(new Set(keys).size).toBe(keys.length);
  });

  it('cancela el horario y deja un solo aviso aplazado con otro id', async () => {
    const { scheduler, pending, openings } = setup();
    await scheduler.scheduleReminder(once);
    const originalId = pending[0].id;
    await scheduler.schedulePostponedReminder({
      scheduleId: once.scheduleId,
      plannedDate: '2026-12-10',
      plannedTime: '09:00',
      postponedUntil: '2026-12-10T09:15:00.000Z',
    });

    expect(pending.map((item) => item.id)).toEqual([
      reminderNotificationId('postponed', once.scheduleId, '2026-12-10', '09:00'),
    ]);
    expect(pending[0].id).not.toBe(originalId);
    expect(pending[0]).toMatchObject({ title: SCHEDULE_REMINDER_TITLE, body: SCHEDULE_REMINDER_BODY });
    expect(Object.keys(pending[0].extra ?? {})).toEqual(['scheduleReminderToken']);
    expect(await scheduler.listPostponedReminders()).toEqual([{
      scheduleId: once.scheduleId,
      plannedDate: '2026-12-10',
      plannedTime: '09:00',
      postponedUntil: '2026-12-10T09:15:00.000Z',
    }]);
    expect(openings).toHaveLength(1);
    expect(openings[0].kind).toBe('postponed');

    await scheduler.cancelScheduleReminder({ scheduleId: once.scheduleId, time: '09:00' });
    expect(pending).toEqual([]);
    expect(openings).toEqual([]);
  });

  it('no aplaza si el aviso nuevo es más lejano que los que ya ocupan la cola', async () => {
    const { scheduler, pending, openings } = setup(1);
    await scheduler.scheduleReminder(sooner);

    await expect(scheduler.schedulePostponedReminder({
      scheduleId: 'other',
      plannedDate: '2026-12-20',
      plannedTime: '09:00',
      postponedUntil: '2026-12-20T09:00:00.000Z',
    })).rejects.toThrow('schedule-limit');

    expect(pending).toHaveLength(1);
    expect(openings.map((item) => item.occurrence.scheduleId)).toEqual(['sooner']);
    expect(await scheduler.listPostponedReminders()).toEqual([]);
    expect(scheduler.scheduleLimitReached()).toBe(true);
  });

  it('un aplazamiento más próximo sustituye al aviso más lejano', async () => {
    const { scheduler, pending, openings } = setup(1);
    await scheduler.scheduleReminder(later);
    await scheduler.schedulePostponedReminder({
      scheduleId: 'sooner',
      plannedDate: '2026-12-10',
      plannedTime: '09:00',
      postponedUntil: '2026-12-10T09:15:00.000Z',
    });

    expect(pending).toHaveLength(1);
    expect(openings.map((item) => item.kind)).toEqual(['postponed']);
    expect(scheduler.scheduleLimitReached()).toBe(true);
  });

  it('retira el aviso ya entregado al cancelar el horario', async () => {
    const { scheduler, pending, delivered, openings } = setup();
    await scheduler.scheduleReminder(once);
    delivered.push(pending[0]);
    pending.splice(0, pending.length);

    await scheduler.cancelScheduleReminder({ scheduleId: once.scheduleId, time: '09:00' });

    expect(pending).toEqual([]);
    expect(delivered).toEqual([]);
    expect(openings).toEqual([]);
  });

  it('no reprograma una pauta cancelada aunque tuviera un aplazamiento', async () => {
    const { scheduler, pending, openings } = setup();
    const daily: ScheduleReminder = {
      ...once,
      scheduleId: 'daily',
      scheduleKind: 'continuous',
      frequency: 'daily',
      startDate: '2026-12-01',
    };
    await scheduler.scheduleReminder(daily);
    await scheduler.schedulePostponedReminder({
      scheduleId: 'daily',
      plannedDate: '2026-12-10',
      plannedTime: '09:00',
      postponedUntil: '2026-12-10T09:15:00.000Z',
    });

    await scheduler.cancelScheduleReminder({ scheduleId: 'daily', time: '09:00' });
    await scheduler.cancelPostponedReminder({
      scheduleId: 'daily',
      plannedDate: '2026-12-10',
      plannedTime: '09:00',
    });
    await scheduler.scheduleReminder(once);

    expect(pending.every((item) => item.id !== reminderNotificationId('postponed', 'daily', '2026-12-10', '09:00'))).toBe(true);
    expect(openings.every((item) => item.occurrence.scheduleId !== 'daily')).toBe(true);
    expect(await scheduler.listPostponedReminders()).toEqual([]);
    expect(await scheduler.listScheduleReminders()).toEqual([once]);
  });

  it('al sustituir las reglas activas descarta el aplazamiento de la pauta que ya no está', async () => {
    const { scheduler, pending, openings } = setup();
    const daily: ScheduleReminder = {
      ...once,
      scheduleId: 'daily',
      scheduleKind: 'continuous',
      frequency: 'daily',
      startDate: '2026-12-01',
    };
    await scheduler.scheduleReminder(daily);
    await scheduler.schedulePostponedReminder({
      scheduleId: 'daily',
      plannedDate: '2026-12-10',
      plannedTime: '09:00',
      postponedUntil: '2026-12-10T09:15:00.000Z',
    });

    await scheduler.scheduleReminder(once);

    expect(openings.map((item) => item.occurrence.scheduleId)).toEqual(['once']);
    expect(pending).toHaveLength(1);
    expect(await scheduler.listPostponedReminders()).toEqual([]);
  });

  it('vacía reglas y aplazamientos al retirar los avisos y no los recrea al cancelar', async () => {
    const { scheduler, pending, openings } = setup();
    const daily: ScheduleReminder = {
      ...once,
      scheduleId: 'daily',
      scheduleKind: 'continuous',
      frequency: 'daily',
      startDate: '2026-12-01',
    };
    await scheduler.scheduleReminder(daily);
    await scheduler.schedulePostponedReminder({
      scheduleId: 'daily',
      plannedDate: '2026-12-10',
      plannedTime: '09:00',
      postponedUntil: '2026-12-10T09:15:00.000Z',
    });
    const scheduledCalls = schedulePlugin.mock.calls.length;

    await scheduler.dismissPautaNotifications();
    await scheduler.cancelScheduleReminder({ scheduleId: 'daily', time: '09:00' });
    await scheduler.cancelPostponedReminder({
      scheduleId: 'daily',
      plannedDate: '2026-12-10',
      plannedTime: '09:00',
    });

    expect(schedulePlugin.mock.calls.length).toBe(scheduledCalls);
    expect(pending).toEqual([]);
    expect(openings).toEqual([]);
    expect(await scheduler.listScheduleReminders()).toEqual([]);
    expect(await scheduler.listPostponedReminders()).toEqual([]);
  });

  it('retira avisos pendientes y entregados al retirar los de pauta', async () => {
    const { scheduler, pending, delivered, openings } = setup();
    await scheduler.scheduleReminder(once);
    delivered.push(pending[0]);
    pending.splice(0, pending.length);
    pending.push({ id: 99, title: 'otro', body: 'otro' });
    delivered.push({ id: 98, title: 'otro', body: 'otro', extra: { note: 'ajeno' } });

    await scheduler.dismissPautaNotifications();

    expect(pending.map((item) => item.id)).toEqual([99]);
    expect(delivered.map((item) => item.id)).toEqual([98]);
    expect(openings).toEqual([]);
  });

  it('un fallo al guardar el token no se marca como tope', async () => {
    setup();
    const { store } = memoryOpenings(() => { throw new Error('disk'); });
    const failing = createCapacitorNotificationScheduler({
      clock: () => new Date(2026, 11, 10, 8, 0, 0),
      openings: store,
    });
    await expect(failing.scheduleReminder(once)).rejects.toThrow('schedule-failed');
    expect(failing.scheduleLimitReached()).toBe(false);
  });

  it('en Android delega en el plugin Java y en la web no programa', async () => {
    const { scheduler } = setup();
    getPlatform.mockReturnValue('android');
    await scheduler.scheduleReminder(once);
    expect(scheduleAndroid).toHaveBeenCalledOnce();
    expect(schedulePlugin).not.toHaveBeenCalled();

    getPlatform.mockReturnValue('web');
    await scheduler.scheduleReminder(once);
    expect(schedulePlugin).not.toHaveBeenCalled();
    expect(scheduleAndroid).toHaveBeenCalledOnce();
  });

  it('en iOS el permiso exacto queda concedido sin consultar Android', async () => {
    const { scheduler } = setup();
    await expect(scheduler.checkPermission()).resolves.toBe('granted');
    await expect(scheduler.checkExactPermission()).resolves.toBe('granted');
    expect(LocalNotifications.checkExactNotificationSetting).not.toHaveBeenCalled();
  });
});
