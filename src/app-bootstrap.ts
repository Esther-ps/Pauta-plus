import { findScheduleReminderDetail } from './application/notifications/find-schedule-reminder-detail.js';
import { postponeReminderOccurrence } from './application/notifications/postpone-reminder-occurrence.js';
import {
  reconcileScheduleReminders,
  type ReminderStatus,
} from './application/notifications/reconcile-schedule-reminders.js';
import type { Result } from './application/result.js';
import { ensureIntakesThrough } from './application/intakes/intake-generation.js';
import { findDailyIntakes } from './application/intakes/find-daily-intakes.js';
import { findReminderIntakeByToken } from './application/intakes/find-reminder-intake-by-token.js';
import { buildMedicationReport } from './application/intakes/build-medication-report.js';
import { findIntakeHistory } from './application/intakes/find-intake-history.js';
import { findIntakeSummary } from './application/intakes/find-intake-summary.js';
import {
  medicationReportPdfFilename,
  renderMedicationReportPdf,
} from './application/intakes/render-medication-report-pdf.js';
import { recordIntake, correctIntake, type IntakeChange } from './application/intakes/change-intake.js';
import { findConsentStatus } from './application/consent/find-consent-status.js';
import { grantConsent } from './application/consent/grant-consent.js';
import { withdrawConsent } from './application/consent/withdraw-consent.js';
import { wipeLocalData } from './application/local-data/wipe-local-data.js';
import { registerProduct } from './application/products/register-product.js';
import { editProduct } from './application/products/edit-product.js';
import { deactivateProductUseCase } from './application/products/deactivate-product.js';
import { deleteProduct } from './application/products/delete-product.js';
import { findCimaMedicine } from './application/cima/find-cima-medicine.js';
import { findCimaMedicines } from './application/cima/find-cima-medicines.js';
import { findProducts } from './application/products/find-products.js';
import { registerProductFromCima } from './application/products/register-product-from-cima.js';
import { deleteSchedule } from './application/schedules/delete-schedule.js';
import { editSchedule } from './application/schedules/edit-schedule.js';
import { findSchedules } from './application/schedules/find-schedules.js';
import { pauseSchedule } from './application/schedules/pause-schedule.js';
import { registerSchedule } from './application/schedules/register-schedule.js';
import { resumeSchedule } from './application/schedules/resume-schedule.js';
import { finalizeSchedule } from './application/schedules/finalize-schedule.js';
import { recordAsNeededIntake } from './application/intakes/record-as-needed-intake.js';
import { findScanEvaluationImageConsent } from './application/consent/find-scan-evaluation-image-consent.js';
import { findScanTelemetryConsent } from './application/consent/find-scan-telemetry-consent.js';
import { grantScanEvaluationImageConsent } from './application/consent/grant-scan-evaluation-image-consent.js';
import { grantScanTelemetryConsent } from './application/consent/grant-scan-telemetry-consent.js';
import { withdrawScanEvaluationImageConsent } from './application/consent/withdraw-scan-evaluation-image-consent.js';
import { withdrawScanTelemetryConsent } from './application/consent/withdraw-scan-telemetry-consent.js';
import { scanEvaluationImagesEnabledFromVite } from './application/scan/scan-evaluation-image-env.js';
import { enqueueMedicineBoxScanEvaluationImage } from './application/scan/enqueue-medicine-box-scan-evaluation-image.js';
import { prepareMedicineBoxEvaluationImageCaptureIfAllowed } from './application/scan/prepare-medicine-box-evaluation-image-capture.js';
import { recordMedicineBoxScanTelemetry } from './application/scan/record-medicine-box-scan-telemetry.js';
import type { ConsentRepository } from './domain/consent/consent-repository.js';
import type { OptionalConsentRepository } from './domain/consent/optional-consent-repository.js';
import type { LocalDataWiper } from './domain/local-data/local-data-wiper.js';
import type { ProductRepository } from './domain/products/product-repository.js';
import type { ScheduleRepository } from './domain/schedules/schedule-repository.js';
import type { IntakeRepository, IntakeScheduleSource } from './domain/intakes/intake-repository.js';
import { createSqliteConsentRepository } from './infrastructure/consent/sqlite-consent-repository.js';
import { createSqliteOptionalConsentRepository } from './infrastructure/consent/sqlite-optional-consent-repository.js';
import { createSqliteLocalDataWiper } from './infrastructure/local-data/sqlite-local-data-wiper.js';
import { createSqliteProductRepository } from './infrastructure/products/sqlite-product-repository.js';
import { createSqliteScheduleRepository } from './infrastructure/schedules/sqlite-schedule-repository.js';
import { createSqliteIntakeRepository } from './infrastructure/intakes/sqlite-intake-repository.js';
import { createSqliteIntakeScheduleSource } from './infrastructure/intakes/sqlite-intake-schedule-source.js';
import { migrateUserSchema } from './infrastructure/sqlite/migrate-user-schema.js';
import { createCapacitorNotificationScheduler } from './infrastructure/notifications/capacitor-notification-scheduler.js';
import { createSqliteReminderOpeningStore } from './infrastructure/notifications/sqlite-reminder-opening-store.js';
import { listenForAndroidReminderPostpone } from './platform/notifications/capacitor-local-notifications.js';
import { createSqliteReminderPostponementRepository } from './infrastructure/notifications/sqlite-reminder-postponement-repository.js';
import type { CimaMedicinesPort } from './domain/cima/cima-medicines-port.js';
import { createCimaRestMedicinesClient } from './infrastructure/cima/create-cima-rest-medicines-client.js';
import type { AppRootProps } from './presentation/app/AppRoot.js';
import { PRIVACY_PURPOSE_VERSION } from './application/consent/privacy-purpose.js';
import { scanUnavailable } from './domain/errors/catalog.js';
import { Capacitor } from '@capacitor/core';
import type { MedicineBoxImagePort } from './domain/scan/medicine-box-image-port.js';
import { captureMedicineBoxImage } from './application/scan/capture-medicine-box-image.js';
import { discardMedicineBoxImage } from './application/scan/discard-medicine-box-image.js';
import { findCimaMedicinesForLabel } from './application/scan/find-cima-medicines-for-label.js';
import { recognizeMedicineBox } from './application/scan/recognize-medicine-box.js';
import {
  createMedicineBoxScanPostHogAdapters,
  isScanTelemetryPostHogConfigured,
  type ScanTelemetryEnv,
} from './infrastructure/scan/create-medicine-box-scan-telemetry.js';
import { prepareMedicineBoxEvaluationImageBounded } from './infrastructure/scan/prepare-medicine-box-evaluation-image.js';
import {
  adoptMedicineBoxRestoredCapture,
  createMedicineBoxImageAdapter,
} from './infrastructure/scan/create-medicine-box-image-adapter.js';
import {
  listenForMedicineBoxCameraRestore,
  takePendingRestoredMedicineBoxCapture,
} from './platform/scan/capacitor-medicine-box-camera.js';
import { createJsPdfMedicationReportRenderer } from './infrastructure/reports/jspdf-medication-report-renderer.js';
import type { MedicationReportDelivery } from './domain/reports/medication-report-delivery.js';
import {
  downloadMedicationReportPdf,
  medicationReportNativeDeliveryAvailable,
  saveMedicationReportPdf,
  shareMedicationReportPdf,
} from './platform/reports/medication-report-delivery.js';
import { openCapacitorSqlite } from './platform/sqlite/capacitor-sqlite-database.js';
import { openIndexedDbSqlite } from './platform/sqlite/indexeddb-sqlite-database.js';
import { technicalUnexpected } from './application/result.js';

let medicineBoxImage: MedicineBoxImagePort = createMedicineBoxImageAdapter();
listenForMedicineBoxCameraRestore();

export function getMedicineBoxImagePort(): MedicineBoxImagePort {
  return medicineBoxImage;
}

export type AppPersistence = {
  products: ProductRepository;
  schedules: ScheduleRepository;
  intakes: IntakeRepository;
  intakeSchedules: IntakeScheduleSource;
  postponements: ReturnType<typeof createSqliteReminderPostponementRepository>;
  consent: ConsentRepository;
  optionalConsent: OptionalConsentRepository;
  wiper: LocalDataWiper;
  reminderOpenings: ReturnType<typeof createSqliteReminderOpeningStore>;
  close: () => Promise<void>;
};

const DB_OPEN_TIMEOUT_MS = 30_000;

let persistenceOpenPromise: Promise<AppPersistence> | undefined;
let cimaMedicinesClient: CimaMedicinesPort | undefined;

function getCimaMedicinesClient(): CimaMedicinesPort {
  cimaMedicinesClient ??= createCimaRestMedicinesClient();
  return cimaMedicinesClient;
}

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
  const clock = () => new Date();
  const handle = Capacitor.getPlatform() === 'web'
    ? await openIndexedDbSqlite()
    : await openCapacitorSqlite();
  await migrateUserSchema(handle.executor, clock);

  return {
    products: createSqliteProductRepository(handle.executor, clock),
    schedules: createSqliteScheduleRepository(handle.executor, clock),
    intakes: createSqliteIntakeRepository(handle.executor),
    intakeSchedules: createSqliteIntakeScheduleSource(handle.executor),
    postponements: createSqliteReminderPostponementRepository(handle.executor),
    consent: createSqliteConsentRepository(handle.executor),
    optionalConsent: createSqliteOptionalConsentRepository(handle.executor),
    wiper: createSqliteLocalDataWiper(handle.executor),
    reminderOpenings: createSqliteReminderOpeningStore(handle.executor),
    close: handle.close,
  };
}

export function scanEvaluationImagesEnabledForPlatform(
  platform: string,
  enabledFromBuild: boolean,
): boolean {
  if (platform === 'ios') {
    return false;
  }
  return enabledFromBuild;
}

export function createAppRootProps(persistence: AppPersistence): AppRootProps {
  const notifications = createCapacitorNotificationScheduler({ openings: persistence.reminderOpenings });
  const clock = () => new Date();
  const ids = { next: () => crypto.randomUUID() };
  const medicationReportRenderer = createJsPdfMedicationReportRenderer();
  const medicationReportDelivery: MedicationReportDelivery = {
    downloadWeb: downloadMedicationReportPdf,
    saveAndroid: saveMedicationReportPdf,
    shareAndroid: shareMedicationReportPdf,
  };

  const productDeps = { products: persistence.products };
  const cima = getCimaMedicinesClient();
  const cimaDeps = { cima };
  const scanEvaluationImagesEnabled = scanEvaluationImagesEnabledForPlatform(
    Capacitor.getPlatform(),
    scanEvaluationImagesEnabledFromVite(),
  );
  const scanTelemetryEnv = scanTelemetryEnvFromVite();
  const isScanTelemetryConsentGranted = async () => {
    const status = await findScanTelemetryConsent({ consent: persistence.optionalConsent });
    return status.ok && status.value.granted;
  };
  const isScanEvaluationImageConsentGranted = async () => {
    const status = await findScanEvaluationImageConsent({ consent: persistence.optionalConsent });
    return status.ok && status.value.granted;
  };

  const medicineBoxScanPostHog = createMedicineBoxScanPostHogAdapters({
    env: scanTelemetryEnv,
    isScanTelemetryConsentGranted,
    isScanEvaluationImageConsentGranted,
    scanEvaluationImagesEnabled,
  });
  const medicineBoxScanTelemetry = medicineBoxScanPostHog.telemetry;

  const evaluationImageRecordDeps = {
    evaluationImage: medicineBoxScanPostHog.evaluationImage,
    scanEvaluationImagesEnabled,
    isScanTelemetryConsentGranted,
    isScanEvaluationImageConsentGranted,
  };

  const prepareEvaluationCaptureDeps = {
    scanEvaluationImagesEnabled,
    isPostHogConfigured: () => isScanTelemetryPostHogConfigured(scanTelemetryEnv),
    isScanTelemetryConsentGranted,
    isScanEvaluationImageConsentGranted,
    prepareBounded: prepareMedicineBoxEvaluationImageBounded,
  };

  medicineBoxImage = createMedicineBoxImageAdapter({
    prepareEvaluationImageCaptureIfAllowed: (filePath) =>
      prepareMedicineBoxEvaluationImageCaptureIfAllowed(prepareEvaluationCaptureDeps, filePath),
  });

  const medicineBoxScanDeps = {
    medicineBoxImage,
    consent: persistence.consent,
  };
  const consentDeps = { consent: persistence.consent, clock };
  const intakeDeps = {
    consent: persistence.consent,
    intakes: persistence.intakes,
    schedules: persistence.intakeSchedules,
    postponements: persistence.postponements,
    clock,
  };
  const medicationReportDeps = { ...intakeDeps, products: persistence.products };
  const medicationReportPdfDeps = { renderer: medicationReportRenderer };
  const scheduleDeps = {
    products: persistence.products,
    schedules: persistence.schedules,
    consent: persistence.consent,
  };
  const reminderDeps = {
    ...scheduleDeps,
    intakeSchedules: persistence.intakeSchedules,
    intakes: persistence.intakes,
    postponements: persistence.postponements,
    clock,
    notifications,
  };
  type ReminderStatusListener = (status: Result<ReminderStatus>) => void;
  const reminderStatusListeners = new Set<ReminderStatusListener>();
  let latestReminderStatus: Result<ReminderStatus> | undefined;
  let localWork: Promise<unknown> = Promise.resolve();

  // Intake queries can materialize rows, so they share the queue with schedule mutations.
  function runLocalWork<T>(operation: () => Promise<T>): Promise<T> {
    const result = localWork.then(operation);
    localWork = result.then(() => undefined, () => undefined);
    return result;
  }

  async function refreshReminders(requestPermission = false): Promise<void> {
    const today = localCivilDate(clock());
    await ensureIntakesThrough(persistence.intakes, persistence.intakeSchedules, persistence.consent, today, today);
    const status = await reconcileScheduleReminders(reminderDeps, { requestPermission });
    latestReminderStatus = status;
    for (const listener of reminderStatusListeners) listener(status);
  }

  function reconcileAfter<T>(operation: () => Promise<Result<T>>): Promise<Result<T>> {
    return runLocalWork(async () => {
      const result = await operation();
      if (result.ok) await refreshReminders();
      return result;
    });
  }

  void listenForAndroidReminderPostpone(() => {
    void runLocalWork(refreshReminders);
  });

  return {
    onFindConsentStatus: () => findConsentStatus(consentDeps),
    onGrantConsent: () =>
      reconcileAfter(() => grantConsent(consentDeps, { purposeVersion: PRIVACY_PURPOSE_VERSION })),
    onWithdrawConsent: () => reconcileAfter(() => withdrawConsent(consentDeps)),
    onWipeLocalData: () =>
      reconcileAfter(async () => {
        await notifications.dismissPautaNotifications();
        const wiped = await wipeLocalData({ wiper: persistence.wiper });
        if (wiped.ok) {
          await medicineBoxScanTelemetry.optOut();
          await medicineBoxScanPostHog.evaluationImage.optOut();
        }
        return wiped;
      }),
    onFindScanTelemetryConsent: () =>
      findScanTelemetryConsent({ consent: persistence.optionalConsent }),
    onGrantScanTelemetryConsent: () =>
      grantScanTelemetryConsent({
        consent: persistence.optionalConsent,
        clock,
        optInScanTelemetry: () => medicineBoxScanTelemetry.optIn(),
      }),
    onWithdrawScanTelemetryConsent: () =>
      withdrawScanTelemetryConsent({
        consent: persistence.optionalConsent,
        clock,
        optOutScanTelemetry: () => medicineBoxScanTelemetry.optOut(),
      }),
    onFindScanEvaluationImageConsent: () =>
      findScanEvaluationImageConsent({ consent: persistence.optionalConsent }),
    onGrantScanEvaluationImageConsent: () =>
      grantScanEvaluationImageConsent({
        consent: persistence.optionalConsent,
        clock,
        optInScanEvaluationImage: () => medicineBoxScanPostHog.evaluationImage.optIn(),
      }),
    onWithdrawScanEvaluationImageConsent: () =>
      withdrawScanEvaluationImageConsent({
        consent: persistence.optionalConsent,
        clock,
        optOutScanEvaluationImage: () => medicineBoxScanPostHog.evaluationImage.optOut(),
      }),
    scanEvaluationImagesBuildEnabled: scanEvaluationImagesEnabled,
    onFindProducts: () => findProducts(productDeps),
    onFindDailyIntakes: (date?: string) => runLocalWork(() => findDailyIntakes(intakeDeps, date)),
    onFindReminderIntakeByToken: (token: string) => runLocalWork(() => findReminderIntakeByToken(intakeDeps, token)),
    onFindIntakeHistory: (query: { fromDate: string; throughDate: string; productId?: string }) =>
      runLocalWork(() => findIntakeHistory(intakeDeps, query)),
    onFindIntakeSummary: (date: string, period: 'day' | 'week' | 'month') =>
      runLocalWork(() => findIntakeSummary(intakeDeps, date, period)),
    onBuildMedicationReport: (query) => runLocalWork(() => buildMedicationReport(medicationReportDeps, query)),
    onRenderMedicationReportPdf: (report) => runLocalWork(() => renderMedicationReportPdf(medicationReportPdfDeps, report)),
    onDownloadMedicationReportPdf: (bytes, filename) => runLocalWork(async () => {
      try {
        await medicationReportDelivery.downloadWeb(
          bytes,
          filename || medicationReportPdfFilename(new Date().toISOString()),
        );
        return { ok: true as const, value: null };
      } catch {
        return technicalUnexpected();
      }
    }),
    onSaveMedicationReportPdf: (bytes, filename) => runLocalWork(async () => {
      try {
        await medicationReportDelivery.saveAndroid(
          bytes,
          filename || medicationReportPdfFilename(new Date().toISOString()),
        );
        return { ok: true as const, value: null };
      } catch {
        return technicalUnexpected();
      }
    }),
    onShareMedicationReportPdf: (bytes, filename) => runLocalWork(async () => {
      try {
        await medicationReportDelivery.shareAndroid(
          bytes,
          filename || medicationReportPdfFilename(new Date().toISOString()),
        );
        return { ok: true as const, value: null };
      } catch {
        return technicalUnexpected();
      }
    }),
    medicationReportShareAvailable: medicationReportNativeDeliveryAvailable(),
    onRecordIntake: (input: IntakeChange) => reconcileAfter(() => recordIntake(intakeDeps, input)),
    onCorrectIntake: (input: IntakeChange) => reconcileAfter(() => correctIntake(intakeDeps, input)),
    onPostponeReminderOccurrence: (input) => runLocalWork(() => postponeReminderOccurrence(reminderDeps, input)),
    reminderPostponeAvailable: reminderDeps.notifications.platform() === 'android'
      || reminderDeps.notifications.platform() === 'ios',
    notificationPlatform: reminderDeps.notifications.platform(),
    onRegisterProduct: (command) =>
      runLocalWork(() => registerProduct({ ...productDeps, consent: persistence.consent, ids }, command)),
    onFindCimaMedicines: (command) => findCimaMedicines(cimaDeps, command),
    onFindCimaMedicine: (command) => findCimaMedicine(cimaDeps, command),
    onRegisterProductFromCima: (command) =>
      reconcileAfter(() =>
        registerProductFromCima(
          { ...productDeps, consent: persistence.consent, ids, cima, schedules: persistence.schedules },
          command,
        )),
    onEditProduct: (command) => reconcileAfter(() => editProduct(productDeps, command)),
    onDeactivateProduct: (command) => reconcileAfter(() => deactivateProductUseCase(productDeps, command)),
    onDeleteProduct: (command) => reconcileAfter(() => deleteProduct(productDeps, command)),
    onFindSchedules: () => findSchedules(scheduleDeps),
    onRegisterSchedule: (command) => reconcileAfter(() => registerSchedule({ ...scheduleDeps, ids }, command)),
    onEditSchedule: (command) => reconcileAfter(() => editSchedule(scheduleDeps, command)),
    onPauseSchedule: (command) => reconcileAfter(() => pauseSchedule(scheduleDeps, command)),
    onResumeSchedule: (command) => reconcileAfter(() => resumeSchedule(scheduleDeps, command)),
    onDeleteSchedule: (command) => reconcileAfter(() => deleteSchedule(scheduleDeps, command)),
    onFinalizeSchedule: (command) => reconcileAfter(() => finalizeSchedule({ ...scheduleDeps, clock }, command)),
    onRecordAsNeededIntake: (command) => reconcileAfter(() => recordAsNeededIntake(intakeDeps, command)),
    onRefreshReminders: () => runLocalWork(refreshReminders),
    onRequestReminderPermission: () => runLocalWork(() => refreshReminders(true)),
    onWatchReminderStatus: (listener) => {
      reminderStatusListeners.add(listener);
      if (latestReminderStatus) listener(latestReminderStatus);
      return () => { reminderStatusListeners.delete(listener); };
    },
    onListenForReminderOpen: notifications.listenForReminderOpen,
    onFindReminderDetail: (scheduleId) =>
      runLocalWork(() => findScheduleReminderDetail(reminderDeps, scheduleId)),
    medicineBoxRecognitionAvailable: medicineBoxImage.recognitionAvailable(),
    onCaptureMedicineBoxImage: (source) => captureMedicineBoxImage(medicineBoxScanDeps, { source }),
    onRecognizeMedicineBox: (handle) =>
      recognizeMedicineBox({ ...medicineBoxScanDeps, clock }, { handle }),
    onRecordScanTelemetry: (observation) =>
      recordMedicineBoxScanTelemetry({ telemetry: medicineBoxScanTelemetry }, observation),
    onEnqueueScanEvaluationImage: (input) =>
      enqueueMedicineBoxScanEvaluationImage(evaluationImageRecordDeps, input),
    onDiscardMedicineBoxImage: (handle) => discardMedicineBoxImage(medicineBoxScanDeps, { handle }),
    onFindCimaMedicinesForLabel: (label, page) =>
      findCimaMedicinesForLabel({ ...medicineBoxScanDeps, ...cimaDeps }, { label, page }),
    onTryRestoreMedicineBoxPreview: async () => {
      const restored = takePendingRestoredMedicineBoxCapture();
      if (!restored) {
        return null;
      }
      const captured = adoptMedicineBoxRestoredCapture(restored);
      if (captured.outcome !== 'captured') {
        return { ok: false, ...scanUnavailable() };
      }
      return {
        ok: true,
        value: {
          handle: captured.value.handle,
          previewUri: captured.value.previewUri,
        },
      };
    },
  };
}

function scanTelemetryEnvFromVite(): ScanTelemetryEnv {
  const env = (import.meta as ImportMeta & { env?: Record<string, unknown> }).env;
  const key = env?.VITE_POSTHOG_KEY;
  const host = env?.VITE_POSTHOG_HOST;
  return {
    VITE_POSTHOG_KEY: typeof key === 'string' ? key : undefined,
    VITE_POSTHOG_HOST: typeof host === 'string' ? host : undefined,
  };
}

function localCivilDate(date: Date): string {
  return `${String(date.getFullYear()).padStart(4, '0')}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}
