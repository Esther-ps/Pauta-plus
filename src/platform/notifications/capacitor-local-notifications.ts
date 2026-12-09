import { Capacitor } from '@capacitor/core';
import { LocalNotifications } from '@capacitor/local-notifications';
import type { NotificationPlatform } from '../../domain/notifications/notification-scheduler.js';

export type CapacitorNotificationPlatform = NotificationPlatform;

export function readCapacitorPlatform(): CapacitorNotificationPlatform {
  const platform = Capacitor.getPlatform();
  if (platform === 'android' || platform === 'ios' || platform === 'web') {
    return platform;
  }
  return 'web';
}

export async function requestLocalNotificationPermission(): Promise<'granted' | 'denied'> {
  const current = await LocalNotifications.checkPermissions();
  if (current.display === 'granted') {
    return 'granted';
  }

  const requested = await LocalNotifications.requestPermissions();
  return requested.display === 'granted' ? 'granted' : 'denied';
}

export async function scheduleLocalNotification(input: {
  id: number;
  title: string;
  body: string;
  at: Date;
}): Promise<void> {
  await LocalNotifications.schedule({
    notifications: [
      {
        id: input.id,
        title: input.title,
        body: input.body,
        schedule: { at: input.at },
      },
    ],
  });
}

export async function listPendingLocalNotificationIds(): Promise<number[]> {
  const pending = await LocalNotifications.getPending();
  return pending.notifications.map((notification) => notification.id);
}

export async function cancelLocalNotification(id: number): Promise<void> {
  await LocalNotifications.cancel({ notifications: [{ id }] });
}