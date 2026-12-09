import {
  notificationPermissionDenied,
  notificationUnavailable,
} from '../../domain/errors/catalog.js';
import { PROBE_NOTIFICATION_ID } from '../../domain/notifications/probe-notification.js';
import type { NotificationScheduler } from '../../domain/notifications/notification-scheduler.js';
import { technicalUnexpected, type Result } from '../result.js';
import { PROBE_NOTIFICATION_BODY, PROBE_NOTIFICATION_TITLE } from './probe-content.js';

export type ScheduleProbeNotificationDeps = {
  notifications: NotificationScheduler;
  clock: () => Date;
};

export type ScheduleProbeNotificationResult = {
  id: number;
};

const DELAY_MS = 5000;

export async function scheduleProbeNotification(
  deps: ScheduleProbeNotificationDeps,
): Promise<Result<ScheduleProbeNotificationResult>> {
  if (deps.notifications.platform() !== 'android') {
    return { ok: false, ...notificationUnavailable() };
  }

  const permission = await deps.notifications.requestPermission();
  if (permission !== 'granted') {
    return { ok: false, ...notificationPermissionDenied() };
  }

  const at = new Date(deps.clock().getTime() + DELAY_MS);

  try {
    await deps.notifications.schedule({
      id: PROBE_NOTIFICATION_ID,
      title: PROBE_NOTIFICATION_TITLE,
      body: PROBE_NOTIFICATION_BODY,
      at,
    });
  } catch {
    return technicalUnexpected();
  }

  return { ok: true, value: { id: PROBE_NOTIFICATION_ID } };
}