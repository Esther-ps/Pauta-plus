import type { NotificationScheduler } from '../../domain/notifications/notification-scheduler.js';

export type ScheduleProbeNotificationDeps = {
  notifications: NotificationScheduler;
  clock: () => Date;
};