import { PROBE_NOTIFICATION_ID } from '../../domain/notifications/probe-notification.js';
import type { NotificationScheduler } from '../../domain/notifications/notification-scheduler.js';
import { technicalUnexpected, type Result } from '../result.js';

export async function clearProbeNotificationIfPending(
  notifications: NotificationScheduler,
): Promise<Result<null>> {
  try {
    const pending = await notifications.pendingIds();
    if (!pending.includes(PROBE_NOTIFICATION_ID)) {
      return { ok: true, value: null };
    }
    await notifications.cancel(PROBE_NOTIFICATION_ID);
    return { ok: true, value: null };
  } catch {
    return technicalUnexpected();
  }
}