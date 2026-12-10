import { cancelProbeNotification } from './application/notifications/cancel-probe-notification.js';
import { scheduleProbeNotification } from './application/notifications/schedule-probe-notification.js';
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

  return {
    onFindConsentStatus: () => findConsentStatus(consentDeps),
    onGrantConsent: () =>
      grantConsent(consentDeps, { purposeVersion: PRIVACY_PURPOSE_VERSION }),
    onWithdrawConsent: () => withdrawConsent(consentDeps),
    onWipeLocalData: () => wipeLocalData({ wiper: persistence.wiper }),
    onFindProducts: () => findProducts(productDeps),
    onRegisterProduct: (command) =>
      registerProduct({ ...productDeps, consent: persistence.consent, ids }, command),
    onEditProduct: (command) => editProduct(productDeps, command),
    onDeactivateProduct: (command) => deactivateProductUseCase(productDeps, command),
    onDeleteProduct: (command) => deleteProduct(productDeps, command),
    onFindSchedules: () => findSchedules(scheduleDeps),
    onRegisterSchedule: (command) => registerSchedule({ ...scheduleDeps, ids }, command),
    onEditSchedule: (command) => editSchedule(scheduleDeps, command),
    onPauseSchedule: (command) => pauseSchedule(scheduleDeps, command),
    onResumeSchedule: (command) => resumeSchedule(scheduleDeps, command),
    onDeleteSchedule: (command) => deleteSchedule(scheduleDeps, command),
    onScheduleProbe: () => scheduleProbeNotification({ notifications, clock }),
    onCancelProbe: () => cancelProbeNotification({ notifications }),
  };
}
