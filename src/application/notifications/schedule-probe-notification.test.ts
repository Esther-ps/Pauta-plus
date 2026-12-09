import { describe, expect, it } from 'vitest';
import { PROBE_NOTIFICATION_ID } from '../../domain/notifications/probe-notification.js';
import type { NotificationScheduler } from '../../domain/notifications/notification-scheduler.js';
import { PROBE_NOTIFICATION_BODY, PROBE_NOTIFICATION_TITLE } from './probe-content.js';
import { scheduleProbeNotification } from './schedule-probe-notification.js';

function createFakeScheduler(
  overrides: Partial<NotificationScheduler> = {},
): NotificationScheduler & {
  scheduled: Array<{ id: number; title: string; body: string; at: Date }>;
  cancelled: number[];
} {
  const scheduled: Array<{ id: number; title: string; body: string; at: Date }> = [];
  const cancelled: number[] = [];

  const scheduler: NotificationScheduler = {
    platform: () => 'android',
    requestPermission: async () => 'granted',
    schedule: async (input) => {
      scheduled.push(input);
    },
    pendingIds: async () => scheduled.map((item) => item.id),
    cancel: async (id) => {
      cancelled.push(id);
      const index = scheduled.findIndex((item) => item.id === id);
      if (index >= 0) {
        scheduled.splice(index, 1);
      }
    },
    ...overrides,
  };

  return Object.assign(scheduler, { scheduled, cancelled });
}

describe('scheduleProbeNotification', () => {
  const fixedNow = new Date('2026-01-15T10:00:00.000Z');

  it('programa la notificación de prueba a los cinco segundos', async () => {
    const notifications = createFakeScheduler();
    const result = await scheduleProbeNotification({
      notifications,
      clock: () => fixedNow,
    });

    expect(result).toEqual({ ok: true, value: { id: PROBE_NOTIFICATION_ID } });
    expect(notifications.scheduled).toHaveLength(1);
    expect(notifications.scheduled[0]).toMatchObject({
      id: PROBE_NOTIFICATION_ID,
      title: PROBE_NOTIFICATION_TITLE,
      body: PROBE_NOTIFICATION_BODY,
      at: new Date(fixedNow.getTime() + 5000),
    });
  });

  it('sustituye la programación anterior cancelando la pendiente', async () => {
    const notifications = createFakeScheduler();
    await scheduleProbeNotification({ notifications, clock: () => fixedNow });
    const second = await scheduleProbeNotification({ notifications, clock: () => fixedNow });

    expect(second.ok).toBe(true);
    expect(notifications.scheduled).toHaveLength(1);
    expect(notifications.cancelled).toEqual([PROBE_NOTIFICATION_ID]);
  });

  it('no programa si el permiso está denegado', async () => {
    const notifications = createFakeScheduler({
      requestPermission: async () => 'denied',
    });
    const result = await scheduleProbeNotification({
      notifications,
      clock: () => fixedNow,
    });

    expect(result).toEqual({
      ok: false,
      kind: 'VALIDATION',
      code: 'notification.permission_denied',
    });
    expect(notifications.scheduled).toHaveLength(0);
  });

  it('devuelve fallo técnico si requestPermission falla', async () => {
    const notifications = createFakeScheduler({
      requestPermission: async () => {
        throw new Error('permission failed');
      },
    });
    const result = await scheduleProbeNotification({
      notifications,
      clock: () => fixedNow,
    });

    expect(result).toEqual({
      ok: false,
      kind: 'TECHNICAL',
      code: 'technical.unexpected',
    });
  });

  it('no programa fuera de Android', async () => {
    const notifications = createFakeScheduler({
      platform: () => 'web',
    });
    const result = await scheduleProbeNotification({
      notifications,
      clock: () => fixedNow,
    });

    expect(result).toEqual({
      ok: false,
      kind: 'UNAVAILABLE',
      code: 'notification.unavailable',
    });
  });

  it('devuelve un fallo técnico si schedule falla', async () => {
    const notifications = createFakeScheduler({
      schedule: async () => {
        throw new Error('plugin failure');
      },
    });
    const result = await scheduleProbeNotification({
      notifications,
      clock: () => fixedNow,
    });

    expect(result).toEqual({
      ok: false,
      kind: 'TECHNICAL',
      code: 'technical.unexpected',
    });
    expect(result).not.toHaveProperty('message');
    expect(result).not.toHaveProperty('cause');
  });
});