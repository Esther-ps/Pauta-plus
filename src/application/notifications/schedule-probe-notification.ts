import {
  notificationPermissionDenied,
  notificationUnavailable,
} from '../../domain/errors/catalog.js';
import { PROBE_NOTIFICATION_ID } from '../../domain/notifications/probe-notification.js';
import type { ScheduleProbeNotificationDeps } from './schedule-probe-notification-deps.js';
import { technicalUnexpected, type Result } from '../result.js';
import { PROBE_NOTIFICATION_BODY, PROBE_NOTIFICATION_TITLE } from './probe-content.js';
import { clearProbeNotificationIfPending } from './probe-notification-guard.js';

export type { ScheduleProbeNotificationDeps } from './schedule-probe-notification-deps.js';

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

  let permission;
  try {
    permission = await deps.notifications.requestPermission();
  } catch {
    return technicalUnexpected();
  }

  if (permission !== 'granted') {
    return { ok: false, ...notificationPermissionDenied() };
  }

  const cleared = await clearProbeNotificationIfPending(deps.notifications);
  if (!cleared.ok) {
    return cleared;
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