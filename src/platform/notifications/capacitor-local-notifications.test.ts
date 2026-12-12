import { beforeEach, describe, expect, it, vi } from 'vitest';

const { getPlatform, addListener, listPostponedReminders, schedulePostponedReminder, cancelPostponedReminder } =
  vi.hoisted(() => ({
    getPlatform: vi.fn(() => 'android'),
    addListener: vi.fn(),
    listPostponedReminders: vi.fn(),
    schedulePostponedReminder: vi.fn(),
    cancelPostponedReminder: vi.fn(),
  }));

vi.mock('@capacitor/core', () => ({
  Capacitor: { getPlatform: getPlatform },
  registerPlugin: () => ({
    listPostponedReminders,
    schedulePostponedReminder,
    cancelPostponedReminder,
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

import {
  cancelPostponedAndroidReminder,
  isReminderPostponeNotificationAction,
  listenForAndroidReminderPostpone,
  listPostponedAndroidReminders,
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