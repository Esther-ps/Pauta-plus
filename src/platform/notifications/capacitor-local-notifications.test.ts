import { beforeEach, describe, expect, it, vi } from 'vitest';

const {
  getPlatform, addListener, listPostponedReminders, schedulePostponedReminder, cancelPostponedReminder,
  scheduleAndroidReminder: scheduleAndroidPlugin, isDisplayEnabled,
} = vi.hoisted(() => ({
  getPlatform: vi.fn(() => 'android'),
  addListener: vi.fn(),
  listPostponedReminders: vi.fn(),
  schedulePostponedReminder: vi.fn(),
  cancelPostponedReminder: vi.fn(),
  scheduleAndroidReminder: vi.fn(),
  isDisplayEnabled: vi.fn(async () => ({ enabled: true })),
}));

vi.mock('@capacitor/core', () => ({
  Capacitor: { getPlatform: getPlatform },
  registerPlugin: () => ({
    listPostponedReminders,
    schedulePostponedReminder,
    cancelPostponedReminder,
    scheduleReminder: scheduleAndroidPlugin,
    isDisplayEnabled,
  }),
}));

vi.mock('@capacitor/local-notifications', () => ({
  LocalNotifications: {
    addListener,
    checkPermissions: vi.fn(),
    requestPermissions: vi.fn(),
    schedule: vi.fn(),
    getPending: vi.fn(),
    cancel: vi.fn(),
    checkExactNotificationSetting: vi.fn(),
  },
}));

import { LocalNotifications } from '@capacitor/local-notifications';
import {
  cancelPostponedAndroidReminder,
  checkExactLocalNotificationPermission,
  checkLocalNotificationPermission,
  isReminderPostponeNotificationAction,
  listenForAndroidReminderOpen,
  listenForAndroidReminderPostpone,
  listPostponedAndroidReminders,
  scheduleAndroidReminder,
  schedulePostponedAndroidReminder,
} from './capacitor-local-notifications.js';

describe('capacitor local notifications postpone bridge', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    getPlatform.mockReturnValue('android');
    addListener.mockResolvedValue({ remove: vi.fn() });
  });

  it('detecta las acciones de posponer del plugin', () => {
    expect(isReminderPostponeNotificationAction('postpone_10')).toBe(true);
    expect(isReminderPostponeNotificationAction('tap')).toBe(false);
  });

  it('lista y programa aplazamientos solo en Android', async () => {
    listPostponedReminders.mockResolvedValue({
      reminders: [{
        scheduleId: 's1',
        plannedDate: '2026-03-02',
        plannedTime: '09:00',
        postponedUntil: '2026-03-02T09:10:00.000Z',
      }],
    });

    await expect(listPostponedAndroidReminders()).resolves.toHaveLength(1);
    await schedulePostponedAndroidReminder({
      scheduleId: 's1',
      plannedDate: '2026-03-02',
      plannedTime: '09:00',
      postponedUntil: '2026-03-02T09:15:00.000Z',
    });
    await cancelPostponedAndroidReminder({
      scheduleId: 's1',
      plannedDate: '2026-03-02',
      plannedTime: '09:00',
    });

    expect(schedulePostponedReminder).toHaveBeenCalledOnce();
    expect(cancelPostponedReminder).toHaveBeenCalledOnce();
  });

  it('escucha apertura y aplazamiento en iOS y no usa las alarmas de Android', async () => {
    getPlatform.mockReturnValue('ios');
    vi.mocked(LocalNotifications.checkPermissions).mockResolvedValue({ display: 'granted' });
    const open = vi.fn();
    const postpone = vi.fn();

    await listenForAndroidReminderOpen(open);
    await listenForAndroidReminderPostpone(postpone);
    await expect(checkLocalNotificationPermission()).resolves.toBe('granted');
    await expect(checkExactLocalNotificationPermission()).resolves.toBe('granted');
    await scheduleAndroidReminder({
      scheduleId: 's1', time: '09:00', scheduleKind: 'temporary', cyclePattern: null,
      frequency: 'daily', weekdays: [], startDate: '2026-12-10', endDate: '2026-12-11',
    });

    expect(addListener).toHaveBeenCalledTimes(2);
    expect(isDisplayEnabled).not.toHaveBeenCalled();
    expect(LocalNotifications.checkExactNotificationSetting).not.toHaveBeenCalled();
    expect(scheduleAndroidPlugin).not.toHaveBeenCalled();
  });

  it('el toque en iOS entrega solo el token', async () => {
    getPlatform.mockReturnValue('ios');
    const open = vi.fn();
    let captured: ((action: {
      actionId: string;
      notification: { extra: Record<string, unknown> };
    }) => void) | undefined;
    addListener.mockImplementation(async (_event, handler) => {
      captured = handler;
      return { remove: vi.fn() };
    });

    await listenForAndroidReminderOpen(open);
    captured?.({
      actionId: 'tap',
      notification: {
        extra: {
          scheduleReminderToken: '11111111-1111-4111-8111-111111111111',
          productName: 'Medicamento ficticio',
          doseAmount: '2',
          doseUnit: 'unidades QA',
          status: 'taken',
        },
      },
    });

    expect(open).toHaveBeenCalledOnce();
    expect(open.mock.calls[0]?.[0]).toEqual({ token: '11111111-1111-4111-8111-111111111111' });
  });

  it('reconcilia al pulsar posponer en la notificación con la app abierta', async () => {
    const listener = vi.fn();
    let captured: ((action: { actionId: string }) => void) | undefined;
    addListener.mockImplementation(async (_event, handler) => {
      captured = handler;
      return { remove: vi.fn() };
    });

    await listenForAndroidReminderPostpone(listener);
    captured?.({ actionId: 'postpone_5' });
    expect(listener).toHaveBeenCalledOnce();
  });
});