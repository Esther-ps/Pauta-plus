import { cancelProbeNotification } from './application/notifications/cancel-probe-notification.js';
import { scheduleProbeNotification } from './application/notifications/schedule-probe-notification.js';
import { findScheduleReminderDetail } from './application/notifications/find-schedule-reminder-detail.js';
import {
  reconcileScheduleReminders,
  type ReminderStatus,
} from './application/notifications/reconcile-schedule-reminders.js';
import type { Result } from './application/result.js';
import { findConsentStatus } from './application/consent/find-consent-status.js';
import { grantConsent } from './application/consent/grant-consent.js';
import { withdrawConsent } from './application/consent/withdraw-consent.js';
import { wipeLocalData } from './application/local-data/wipe-local-data.js';
import { registerProduct } from './application/products/register-product.js';
import { editProduct } from './application/products/edit-product.js';
import { deactivateProductUseCase } from './application/products/deactivate-product.js';
import { deleteProduct } from './application/products/delete-product.js';
import { findProducts } from './application/products/find-products.js';
import { deleteSchedule } from './application/schedules/delete-schedule.js';
import { editSchedule } from './application/schedules/edit-schedule.js';
import { findSchedules } from './application/schedules/find-schedules.js';
import { pauseSchedule } from './application/schedules/pause-schedule.js';
import { registerSchedule } from './application/schedules/register-schedule.js';
import { resumeSchedule } from './application/schedules/resume-schedule.js';
import type { ConsentRepository } from './domain/consent/consent-repository.js';
import type { LocalDataWiper } from './domain/local-data/local-data-wiper.js';
import type { ProductRepository } from './domain/products/product-repository.js';
import type { ScheduleRepository } from './domain/schedules/schedule-repository.js';
import { createSqliteConsentRepository } from './infrastructure/consent/sqlite-consent-repository.js';
import { createSqliteLocalDataWiper } from './infrastructure/local-data/sqlite-local-data-wiper.js';
import { createSqliteProductRepository } from './infrastructure/products/sqlite-product-repository.js';
import { createSqliteScheduleRepository } from './infrastructure/schedules/sqlite-schedule-repository.js';
import { migrateUserSchema } from './infrastructure/sqlite/migrate-user-schema.js';
import { createCapacitorNotificationScheduler } from './infrastructure/notifications/capacitor-notification-scheduler.js';
import type { AppRootProps } from './presentation/app/AppRoot.js';
import { PRIVACY_PURPOSE_VERSION } from './application/consent/privacy-purpose.js';
import { Capacitor } from '@capacitor/core';
import { openCapacitorSqlite } from './platform/sqlite/capacitor-sqlite-database.js';
import { openIndexedDbSqlite } from './platform/sqlite/indexeddb-sqlite-database.js';

export type AppPersistence = {
  products: ProductRepository;
  schedules: ScheduleRepository;
  consent: ConsentRepository;
  wiper: LocalDataWiper;
  close: () => Promise<void>;
};

const DB_OPEN_TIMEOUT_MS = 30_000;

let persistenceOpenPromise: Promise<AppPersistence> | undefined;

function withTimeout<T>(promise: Promise<T>, ms: number, message: string): Promise<T> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(message)), ms);
    promise.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (error: unknown) => {
        clearTimeout(timer);
        reject(error);
      },
    );
  });
}

export async function openAppPersistence(): Promise<AppPersistence> {
  if (persistenceOpenPromise) {
    return persistenceOpenPromise;
  }

  persistenceOpenPromise = withTimeout(
    openAppPersistenceInternal(),
    DB_OPEN_TIMEOUT_MS,
    'Timed out opening local database',
  ).catch((error: unknown) => {
    persistenceOpenPromise = undefined;
    throw error;
  });
  return persistenceOpenPromise;
}

async function openAppPersistenceInternal(): Promise<AppPersistence> {
  const handle = Capacitor.getPlatform() === 'web'
    ? await openIndexedDbSqlite()
    : await openCapacitorSqlite();
  await migrateUserSchema(handle.executor);

  return {
    products: createSqliteProductRepository(handle.executor),
    schedules: createSqliteScheduleRepository(handle.executor),
    consent: createSqliteConsentRepository(handle.executor),
    wiper: createSqliteLocalDataWiper(handle.executor),
    close: handle.close,
  };
}

export function createAppRootProps(persistence: AppPersistence): AppRootProps {
  const notifications = createCapacitorNotificationScheduler();
  const clock = () => new Date();
  const ids = { next: () => crypto.randomUUID() };

  const productDeps = { products: persistence.products };
  const consentDeps = { consent: persistence.consent, clock };
  const scheduleDeps = {
    products: persistence.products,
    schedules: persistence.schedules,
    consent: persistence.consent,
  };
  const reminderDeps = { ...scheduleDeps, clock, notifications };
  type ReminderStatusListener = (status: Result<ReminderStatus>) => void;
  const reminderStatusListeners = new Set<ReminderStatusListener>();
  let latestReminderStatus: Result<ReminderStatus> | undefined;
  let reminderWork: Promise<unknown> = Promise.resolve();

  function runReminderWork<T>(operation: () => Promise<T>): Promise<T> {
    const result = reminderWork.then(operation);
    reminderWork = result.then(() => undefined, () => undefined);
    return result;
  }

  async function refreshReminders(requestPermission = false): Promise<void> {
    const status = await reconcileScheduleReminders(reminderDeps, { requestPermission });
    latestReminderStatus = status;
    for (const listener of reminderStatusListeners) listener(status);
  }

  function reconcileAfter<T>(operation: () => Promise<Result<T>>): Promise<Result<T>> {
    return runReminderWork(async () => {
      const result = await operation();
      if (result.ok) await refreshReminders();
      return result;
    });
  }

  return {
    onFindConsentStatus: () => findConsentStatus(consentDeps),
    onGrantConsent: () =>
      reconcileAfter(() => grantConsent(consentDeps, { purposeVersion: PRIVACY_PURPOSE_VERSION })),
    onWithdrawConsent: () => reconcileAfter(() => withdrawConsent(consentDeps)),
    onWipeLocalData: () => reconcileAfter(() => wipeLocalData({ wiper: persistence.wiper })),
    onFindProducts: () => findProducts(productDeps),
    onRegisterProduct: (command) =>
      registerProduct({ ...productDeps, consent: persistence.consent, ids }, command),
    onEditProduct: (command) => reconcileAfter(() => editProduct(productDeps, command)),
    onDeactivateProduct: (command) => reconcileAfter(() => deactivateProductUseCase(productDeps, command)),
    onDeleteProduct: (command) => reconcileAfter(() => deleteProduct(productDeps, command)),
    onFindSchedules: () => findSchedules(scheduleDeps),
    onRegisterSchedule: (command) => reconcileAfter(() => registerSchedule({ ...scheduleDeps, ids }, command)),
    onEditSchedule: (command) => reconcileAfter(() => editSchedule(scheduleDeps, command)),
    onPauseSchedule: (command) => reconcileAfter(() => pauseSchedule(scheduleDeps, command)),
    onResumeSchedule: (command) => reconcileAfter(() => resumeSchedule(scheduleDeps, command)),
    onDeleteSchedule: (command) => reconcileAfter(() => deleteSchedule(scheduleDeps, command)),
    onRefreshReminders: () => runReminderWork(refreshReminders),
    onRequestReminderPermission: () => runReminderWork(() => refreshReminders(true)),
    onWatchReminderStatus: (listener) => {
      reminderStatusListeners.add(listener);
      if (latestReminderStatus) listener(latestReminderStatus);
      return () => { reminderStatusListeners.delete(listener); };
    },
    onListenForReminderOpen: notifications.listenForReminderOpen,
    onFindReminderDetail: (scheduleId) =>
      runReminderWork(() => findScheduleReminderDetail(reminderDeps, scheduleId)),
    onScheduleProbe: () => scheduleProbeNotification({ notifications, clock }),
    onCancelProbe: () => cancelProbeNotification({ notifications }),
  };
}
