import { notificationMissing } from '../../domain/errors/catalog.js';
import { PROBE_NOTIFICATION_ID } from '../../domain/notifications/probe-notification.js';
import type { NotificationScheduler } from '../../domain/notifications/notification-scheduler.js';
import { technicalUnexpected, type Result } from '../result.js';

export type CancelProbeNotificationDeps = {
  notifications: NotificationScheduler;
};

export type CancelProbeNotificationResult = {
  id: number;
};

export async function cancelProbeNotification(
  deps: CancelProbeNotificationDeps,
): Promise<Result<CancelProbeNotificationResult>> {
  let pending: number[];
  try {
    pending = await deps.notifications.pendingIds();
  } catch {
    return technicalUnexpected();
  }

  if (!pending.includes(PROBE_NOTIFICATION_ID)) {
    return { ok: false, ...notificationMissing() };
  }

  try {
    await deps.notifications.cancel(PROBE_NOTIFICATION_ID);
  } catch {
    return technicalUnexpected();
  }

  return { ok: true, value: { id: PROBE_NOTIFICATION_ID } };
}