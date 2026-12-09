import { describe, expect, it } from 'vitest';
import { PROBE_NOTIFICATION_ID } from '../../domain/notifications/probe-notification.js';
import type { NotificationScheduler } from '../../domain/notifications/notification-scheduler.js';
import { cancelProbeNotification } from './cancel-probe-notification.js';

function createFakeScheduler(pending: number[]): NotificationScheduler {
  const ids = [...pending];

  return {
    platform: () => 'android',
    requestPermission: async () => 'granted',
    schedule: async () => undefined,
    pendingIds: async () => [...ids],
    cancel: async (id) => {
      const index = ids.indexOf(id);
      if (index >= 0) {
        ids.splice(index, 1);
      }
    },
  };
}

describe('cancelProbeNotification', () => {
  it('cancela el identificador pendiente', async () => {
    const notifications = createFakeScheduler([PROBE_NOTIFICATION_ID]);
    const result = await cancelProbeNotification({ notifications });

    expect(result).toEqual({ ok: true, value: { id: PROBE_NOTIFICATION_ID } });
    expect(await notifications.pendingIds()).toEqual([]);
  });

  it('devuelve notification.missing si no hay pendiente', async () => {
    const notifications = createFakeScheduler([]);
    const result = await cancelProbeNotification({ notifications });

    expect(result).toEqual({
      ok: false,
      kind: 'NOT_FOUND',
      code: 'notification.missing',
    });
  });

  it('devuelve fallo técnico si pendingIds falla', async () => {
    const notifications = createFakeScheduler([PROBE_NOTIFICATION_ID]);
    notifications.pendingIds = async () => {
      throw new Error('pending failed');
    };
    const result = await cancelProbeNotification({ notifications });

    expect(result).toEqual({
      ok: false,
      kind: 'TECHNICAL',
      code: 'technical.unexpected',
    });
  });
});