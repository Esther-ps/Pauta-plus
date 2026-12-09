export type NotificationPlatform = 'android' | 'web' | 'ios';

export type NotificationPermission = 'granted' | 'denied';

export type ScheduleNotificationInput = {
  id: number;
  title: string;
  body: string;
  at: Date;
};

export type NotificationScheduler = {
  platform(): NotificationPlatform;
  requestPermission(): Promise<NotificationPermission>;
  schedule(input: ScheduleNotificationInput): Promise<void>;
  pendingIds(): Promise<number[]>;
  cancel(id: number): Promise<void>;
};