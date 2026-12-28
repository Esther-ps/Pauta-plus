import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { ScheduleReminder } from '../../domain/notifications/notification-scheduler.js';

type StoredNotification = {
  id: number;
  title: string;
  body: string;
  schedule?: { at?: Date };
  extra?: Record<string, unknown>;
};

const { getPlatform, schedulePlugin, cancelPlugin, getPending, scheduleAndroid } =
  vi.hoisted(() => ({
    getPlatform: vi.fn(() => 'ios'),
    schedulePlugin: vi.fn(),
    cancelPlugin: vi.fn(),
    getPending: vi.fn(),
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

function setup(limit = 64) {
  const pending: StoredNotification[] = [];
  const openings: { token: string; scheduleId: string; plannedDate: string; plannedTime: string }[] = [];
  let now = new Date(2026, 11, 10, 8, 0, 0);
  schedulePlugin.mockImplementation(async (options: { notifications: StoredNotification[] }) => {
    const notification = options.notifications[0];
    if (pending.length >= limit) throw new Error('Unable to schedule the notification.');
    pending.push(notification);
    return { notifications: [{ id: notification.id }] };
  });
  getPending.mockImplementation(async () => ({ notifications: pending.map((item) => ({ ...item })) }));
  cancelPlugin.mockImplementation(async (options: { notifications: { id: number }[] }) => {
    const ids = new Set(options.notifications.map((item) => item.id));
    for (let index = pending.length - 1; index >= 0; index -= 1) {
      if (ids.has(pending[index].id)) pending.splice(index, 1);
    }
  });
  const scheduler = createCapacitorNotificationScheduler({
    clock: () => now,
    openings: {
      async save(token, occurrence) {
        const index = openings.findIndex((item) =>
          item.scheduleId === occurrence.scheduleId &&
          item.plannedDate === occurrence.plannedDate &&
          item.plannedTime === occurrence.plannedTime);
        const row = { token, ...occurrence };
        if (index >= 0) openings[index] = row;
        else openings.push(row);
      },
      async deleteOccurrence(occurrence) {
        const index = openings.findIndex((item) =>
          item.scheduleId === occurrence.scheduleId &&
          item.plannedDate === occurrence.plannedDate &&
          item.plannedTime === occurrence.plannedTime);
        if (index >= 0) openings.splice(index, 1);
      },
      async deleteSlot(slot) {
        for (let index = openings.length - 1; index >= 0; index -= 1) {
          if (openings[index].scheduleId === slot.scheduleId && openings[index].plannedTime === slot.time) {
            openings.splice(index, 1);
          }
        }
      },
    },
  });
  return { scheduler, pending, openings, setNow: (value: Date) => { now = value; }, setLimit: (value: number) => { limit = value; } };
}

describe('adaptador de recordatorios en iOS', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    getPlatform.mockReturnValue('ios');
  });

  it('programa en iOS el título y el cuerpo genéricos', async () => {
    const { scheduler, pending, openings } = setup();
    await scheduler.scheduleReminder(once);

    expect(pending).toHaveLength(1);
    expect(pending[0]).toMatchObject({ title: SCHEDULE_REMINDER_TITLE, body: SCHEDULE_REMINDER_BODY });
    expect(pending[0].title).toBe('Recordatorio de pauta+');
    expect(pending[0].body).toBe('Abre la aplicación para consultar el detalle.');
    expect(pending[0].schedule?.at).toBeInstanceOf(Date);
    expect(pending[0].schedule).not.toHaveProperty('every');
    const extra = pending[0].extra ?? {};
    expect(extra.scheduleReminderToken).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i,
    );
    expect(extra).not.toHaveProperty('productName');
    expect(extra).not.toHaveProperty('doseAmount');
    expect(extra).not.toHaveProperty('doseUnit');
    expect(extra).not.toHaveProperty('status');
    expect(JSON.stringify(extra)).not.toMatch(/mg|dosis|comprimido/i);
    expect(openings.map((item) => item.token)).toEqual([extra.scheduleReminderToken]);
    expect(await scheduler.listScheduleReminders()).toEqual([once]);
  });

  it('programa primero las ocurrencias más próximas y se detiene cuando el plugin rechaza', async () => {
    const { scheduler, pending } = setup(2);
    await expect(Promise.all([
      scheduler.scheduleReminder(afternoon),
      scheduler.scheduleReminder(morning),
    ])).rejects.toThrow('schedule-limit');

    expect(pending.map((item) => [item.extra?.scheduleId, item.extra?.plannedDate, item.extra?.plannedTime])).toEqual([
      ['morning', '2026-12-10', '09:00'],
      ['afternoon', '2026-12-10', '18:00'],
    ]);
    expect(scheduler.scheduleLimitReached()).toBe(true);
    expect(new Set(pending.map((item) => item.id)).size).toBe(2);
  });

  it('trata como tope un schedule que resuelve sin dejar el aviso pendiente', async () => {
    const { scheduler } = setup();
    schedulePlugin.mockImplementation(async () => ({ notifications: [] }));
    await expect(scheduler.scheduleReminder(once)).rejects.toThrow('schedule-limit');
    expect(scheduler.scheduleLimitReached()).toBe(true);
  });

  it('no duplica al reabrir y sustituye el aviso vencido por el siguiente', async () => {
    const { scheduler, pending, setNow } = setup();
    await scheduler.scheduleReminder(morning);
    const firstId = pending[0].id;
    expect(schedulePlugin).toHaveBeenCalledTimes(3);

    await scheduler.scheduleReminder(morning);
    expect(schedulePlugin).toHaveBeenCalledTimes(3);
    expect(pending.map((item) => item.id)).toContain(firstId);

    setNow(new Date(2026, 11, 10, 10, 0, 0));
    await scheduler.scheduleReminder(morning);
    expect(pending.some((item) => item.extra?.plannedDate === '2026-12-10')).toBe(false);
    expect(pending.some((item) => item.extra?.plannedDate === '2026-12-11' && item.extra?.plannedTime === '09:00')).toBe(true);
    expect(pending[0].id).toBe(reminderNotificationId('schedule', 'morning', '2026-12-11', '09:00'));
  });

  it('sustituye el aviso de iOS del mismo horario', async () => {
    const { scheduler, pending } = setup();
    await scheduler.scheduleReminder(morning);
    const firstIds = pending.map((item) => item.id);
    expect(firstIds.length).toBeGreaterThan(0);

    await scheduler.scheduleReminder(morning);
    expect(pending.map((item) => item.id)).toEqual(firstIds);

    await scheduler.cancelScheduleReminder({ scheduleId: morning.scheduleId, time: '09:00' });
    await scheduler.scheduleReminder({ ...morning, time: '11:00' });
    expect(pending.every((item) => item.extra?.time === '11:00' && item.extra?.plannedTime === '11:00')).toBe(true);
    expect(pending.some((item) => item.extra?.plannedTime === '09:00')).toBe(false);
    const keys = pending.map((item) => `${String(item.extra?.plannedDate)}|${String(item.extra?.plannedTime)}`);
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
    expect(await scheduler.listPostponedReminders()).toEqual([{
      scheduleId: once.scheduleId,
      plannedDate: '2026-12-10',
      plannedTime: '09:00',
      postponedUntil: '2026-12-10T09:15:00.000Z',
    }]);
    expect(openings).toHaveLength(1);

    await scheduler.cancelScheduleReminder({ scheduleId: once.scheduleId, time: '09:00' });
    expect(pending).toEqual([]);
    expect(openings).toEqual([]);
  });

  it('un fallo al guardar el token no se marca como tope', async () => {
    setup();
    const failing = createCapacitorNotificationScheduler({
      clock: () => new Date(2026, 11, 10, 8, 0, 0),
      openings: {
        async save() { throw new Error('disk'); },
        async deleteOccurrence() {},
        async deleteSlot() {},
      },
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
