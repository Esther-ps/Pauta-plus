import { describe, expect, it } from 'vitest';
import { PROBE_NOTIFICATION_ID } from '../../domain/notifications/probe-notification.js';
import type { NotificationScheduler } from '../../domain/notifications/notification-scheduler.js';
import { clearProbeNotificationIfPending } from './probe-notification-guard.js';

function createFakeScheduler(pending: number[]): NotificationScheduler & { cancelled: number[] } {
  const ids = [...pending];
  const cancelled: number[] = [];

  return {
    platform: () => 'android',
    requestPermission: async () => 'granted',
    schedule: async () => undefined,
    pendingIds: async () => [...ids],
    cancel: async (id) => {
      cancelled.push(id);
      const index = ids.indexOf(id);
      if (index >= 0) {
        ids.splice(index, 1);
      }
    },
    cancelled,
  };
}

describe('clearProbeNotificationIfPending', () => {
  it('cancela la prueba pendiente antes de reprogramar', async () => {
    const notifications = createFakeScheduler([PROBE_NOTIFICATION_ID]);
    const result = await clearProbeNotificationIfPending(notifications);

    expect(result).toEqual({ ok: true, value: null });
    expect(notifications.cancelled).toEqual([PROBE_NOTIFICATION_ID]);
  });

  it('no hace nada si no hay prueba pendiente', async () => {
    const notifications = createFakeScheduler([]);
    const result = await clearProbeNotificationIfPending(notifications);

    expect(result).toEqual({ ok: true, value: null });
    expect(notifications.cancelled).toEqual([]);
  });

  it('devuelve fallo técnico si pendingIds falla', async () => {
    const notifications = createFakeScheduler([PROBE_NOTIFICATION_ID]);
    notifications.pendingIds = async () => {
      throw new Error('pending failed');
    };

    const result = await clearProbeNotificationIfPending(notifications);
    expect(result).toEqual({
      ok: false,
      kind: 'TECHNICAL',
      code: 'technical.unexpected',
    });
  });
});