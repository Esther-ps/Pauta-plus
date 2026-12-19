import { useEffect, useState, type ReactNode } from 'react';
import type { Result } from '../../application/result.js';
import type { ConsentStatusView } from '../../application/consent/consent-view.js';
import type { ScanEvaluationImageConsentView } from '../../application/consent/scan-evaluation-image-consent-view.js';
import type { ScanTelemetryConsentView } from '../../application/consent/scan-telemetry-consent-view.js';
import type { ProductView } from '../../application/products/product-view.js';
import type { FindCimaMedicineCommand } from '../../application/cima/find-cima-medicine.js';
import type { FindCimaMedicinesCommand } from '../../application/cima/find-cima-medicines.js';
import type { RegisterProductCommand } from '../../application/products/register-product.js';
import type { RegisterProductFromCimaCommand } from '../../application/products/register-product-from-cima.js';
import type { CimaMedicineDetail } from '../../domain/cima/cima-medicine-detail.js';
import type { EditProductCommand } from '../../application/products/edit-product.js';
import type { ReminderStatus } from '../../application/notifications/reconcile-schedule-reminders.js';
import type { ScheduleReminderDetail } from '../../application/notifications/find-schedule-reminder-detail.js';
import type { DailyIntakeRow } from '../../application/intakes/find-daily-intakes.js';
import type { Intake, IntakeOccurrenceKey } from '../../domain/intakes/intake.js';
import type {
  ReminderPostponeIntervalMinutes,
  ReminderPostponement,
} from '../../application/notifications/reminder-postpone-presentation.js';
import type { OpenedScheduleReminder } from '../../domain/notifications/notification-scheduler.js';
import type { IntakeSummary, SummaryPeriod } from '../../domain/intakes/intake-summary.js';
import type { MedicationReport } from '../../domain/intakes/medication-report.js';
import type { IntakeHistoryQuery } from '../../application/intakes/find-intake-history.js';
import { useAppScreenStore } from '../navigation/app-screen-store.js';
import { AppShell } from '../shell/AppShell.js';
import { AppHeader } from '../shell/AppHeader.js';
import { PrivacyConsentScreen } from '../privacy/PrivacyConsentScreen.js';
import { ProductsScreen } from '../products/ProductsScreen.js';
import { VademecumScreen } from '../vademecum/VademecumScreen.js';
import { SchedulesScreen, type ScheduleActions } from '../schedules/SchedulesScreen.js';
import { SettingsScreen } from '../settings/SettingsScreen.js';
import { IntakesScreen, type IntakeReminderView } from '../intakes/IntakesScreen.js';
import type { CaptureMedicineBoxImageResult } from '../../application/scan/capture-medicine-box-image.js';
import type { MedicineBoxCaptureSource } from '../../application/scan/medicine-box-capture-source.js';
import type { MedicineBoxImageHandle } from '../../application/scan/medicine-box-handle-view.js';
import type { MedicineBoxLabel } from '../../application/scan/medicine-box-label-view.js';
import type { RecognizeMedicineBoxResult } from '../../application/scan/recognize-medicine-box.js';
import type { EnqueueMedicineBoxScanEvaluationImageInput } from '../../application/scan/enqueue-medicine-box-scan-evaluation-image.js';
import type { MedicineBoxScanScreenCallbacks } from '../scan/medicine-box-scan-screen-props.js';
import type { MedicineBoxScanObservation } from '../../application/scan/record-medicine-box-scan-telemetry.js';
import type { CimaMedicineSummaryPage } from '../../application/cima/preview-cima-product-draft.js';

export type AppRootProps = ScheduleActions & {
  onFindConsentStatus: () => Promise<Result<ConsentStatusView>>;
  onGrantConsent: () => Promise<Result<ConsentStatusView>>;
  onWithdrawConsent: () => Promise<Result<ConsentStatusView>>;
  onWipeLocalData: () => Promise<Result<null>>;
  onFindScanTelemetryConsent: () => Promise<Result<ScanTelemetryConsentView>>;
  onGrantScanTelemetryConsent: () => Promise<Result<ScanTelemetryConsentView>>;
  onWithdrawScanTelemetryConsent: () => Promise<Result<ScanTelemetryConsentView>>;
  onFindScanEvaluationImageConsent: () => Promise<Result<ScanEvaluationImageConsentView>>;
  onGrantScanEvaluationImageConsent: () => Promise<Result<ScanEvaluationImageConsentView>>;
  onWithdrawScanEvaluationImageConsent: () => Promise<Result<ScanEvaluationImageConsentView>>;
  scanEvaluationImagesBuildEnabled: boolean;
  onFindProducts: () => Promise<Result<ProductView[]>>;
  onFindDailyIntakes?: (date?: string) => Promise<Result<DailyIntakeRow[]>>;
  onPostponeReminderOccurrence?: (
    input: IntakeOccurrenceKey & { intervalMinutes: ReminderPostponeIntervalMinutes },
  ) => Promise<Result<ReminderPostponement>>;
  reminderPostponeAvailable?: boolean;
  onFindReminderIntakeByToken?: (token: string) => Promise<Result<Intake>>;
  onFindIntakeHistory?: (query: { fromDate: string; throughDate: string; productId?: string }) => Promise<Result<Intake[]>>;
  onFindIntakeSummary?: (date: string, period: SummaryPeriod) => Promise<Result<IntakeSummary>>;
  onBuildMedicationReport?: (query: IntakeHistoryQuery) => Promise<Result<MedicationReport>>;
  onRenderMedicationReportPdf?: (report: MedicationReport) => Promise<Result<Uint8Array>>;
  onDownloadMedicationReportPdf?: (bytes: Uint8Array, filename: string) => Promise<Result<null>>;
  onSaveMedicationReportPdf?: (bytes: Uint8Array, filename: string) => Promise<Result<null>>;
  onShareMedicationReportPdf?: (bytes: Uint8Array, filename: string) => Promise<Result<null>>;
  medicationReportShareAvailable?: boolean;
  onRecordIntake?: (input: IntakeOccurrenceKey & { status: 'pending' | 'taken' | 'skipped'; actualAt?: string | null }) => Promise<Result<Intake>>;
  onRecordAsNeededIntake?: (input: { scheduleId: string; actualAt?: string }) => Promise<Result<Intake>>;
  onCorrectIntake?: (input: IntakeOccurrenceKey & { status: 'pending' | 'taken' | 'skipped'; actualAt?: string | null }) => Promise<Result<Intake | null>>;
  onRegisterProduct: (command: RegisterProductCommand) => Promise<Result<ProductView>>;
  onFindCimaMedicines: (command: FindCimaMedicinesCommand) => Promise<Result<CimaMedicineSummaryPage>>;
  onFindCimaMedicine: (command: FindCimaMedicineCommand) => Promise<Result<CimaMedicineDetail>>;
  onRegisterProductFromCima: (command: RegisterProductFromCimaCommand) => Promise<Result<ProductView>>;
  onEditProduct: (command: EditProductCommand) => Promise<Result<ProductView>>;
  onDeactivateProduct: (command: { id: string }) => Promise<Result<ProductView>>;
  onDeleteProduct: (command: { id: string }) => Promise<Result<ProductView>>;
  onRefreshReminders: () => Promise<void>;
  onRequestReminderPermission: () => Promise<void>;
  onWatchReminderStatus: (listener: (status: Result<ReminderStatus>) => void) => () => void;
  onListenForReminderOpen: (listener: (reminder: OpenedScheduleReminder) => void) => Promise<() => Promise<void>>;
  onFindReminderDetail: (scheduleId: string) => Promise<Result<ScheduleReminderDetail>>;
  medicineBoxRecognitionAvailable: boolean;
  onCaptureMedicineBoxImage: (
    source: MedicineBoxCaptureSource,
  ) => Promise<CaptureMedicineBoxImageResult>;
  onRecognizeMedicineBox: (handle: MedicineBoxImageHandle) => Promise<RecognizeMedicineBoxResult>;
  onRecordScanTelemetry: (observation: MedicineBoxScanObservation) => Promise<Result<void>>;
  onEnqueueScanEvaluationImage?: (input: EnqueueMedicineBoxScanEvaluationImageInput) => void;
  onDiscardMedicineBoxImage: (handle: MedicineBoxImageHandle) => Promise<Result<void>>;
  onFindCimaMedicinesForLabel: (
    label: MedicineBoxLabel,
    page?: number,
  ) => Promise<Result<CimaMedicineSummaryPage>>;
  onTryRestoreMedicineBoxPreview: () => Promise<
    Result<{ handle: MedicineBoxImageHandle; previewUri: string }> | null
  >;
};

export function AppRoot(props: AppRootProps) {
  const screen = useAppScreenStore((state) => state.screen);
  const openToday = useAppScreenStore((state) => state.openToday);
  const openTab = useAppScreenStore((state) => state.openTab);
  const activeTab = useAppScreenStore((state) => state.activeTab);
  const openPrivacy = useAppScreenStore((state) => state.openPrivacy);
  const openMedication = useAppScreenStore((state) => state.openMedication);
  const openSchedules = useAppScreenStore((state) => state.openSchedules);
  const openSettings = useAppScreenStore((state) => state.openSettings);
  const openPrivacyInfo = useAppScreenStore((state) => state.openPrivacyInfo);
  const openVademecumWithNregistro = useAppScreenStore((state) => state.openVademecumWithNregistro);
  const openProductsWithDraft = useAppScreenStore((state) => state.openProductsWithDraft);
  const [bootstrapped, setBootstrapped] = useState(false);
  const [hasCurrentConsent, setHasCurrentConsent] = useState(false);
  const [scanTelemetryGranted, setScanTelemetryGranted] = useState(false);
  const [scanEvaluationImageGranted, setScanEvaluationImageGranted] = useState(false);
  const [reminderStatus, setReminderStatus] = useState<Result<ReminderStatus> | null>(null);
  const [reminderDetail, setReminderDetail] = useState<ScheduleReminderDetail | null>(null);
  const [intakeReminder, setIntakeReminder] = useState<IntakeReminderView | null>(null);
  const [foregroundVersion, setForegroundVersion] = useState(0);

  useEffect(() => {
    let active = true;
    void (async () => {
      const [status, telemetryStatus, evaluationStatus] = await Promise.all([
        props.onFindConsentStatus(),
        props.onFindScanTelemetryConsent(),
        props.scanEvaluationImagesBuildEnabled ? props.onFindScanEvaluationImageConsent() : Promise.resolve(null),
      ]);
      if (!active) return;
      if (telemetryStatus.ok) {
        setScanTelemetryGranted(telemetryStatus.value.granted);
      }
      if (evaluationStatus?.ok) {
        setScanEvaluationImageGranted(evaluationStatus.value.granted);
      }
      if (status.ok && status.value.granted) {
        setHasCurrentConsent(true);
        openToday();
      } else {
        setHasCurrentConsent(false);
        openPrivacy();
      }
      setBootstrapped(true);
    })();
    return () => { active = false; };
  }, [
    props.onFindConsentStatus,
    props.onFindScanTelemetryConsent,
    props.onFindScanEvaluationImageConsent,
    props.scanEvaluationImagesBuildEnabled,
    openToday,
    openPrivacy,
  ]);

  useEffect(() => {
    if (!bootstrapped) return;
    let active = true;
    let latestOpen = 0;
    const stopWatching = props.onWatchReminderStatus(setReminderStatus);
    const refresh = () => {
      void props.onRefreshReminders();
      setForegroundVersion((version) => version + 1);
    };
    const onVisible = () => {
      if (document.visibilityState === 'visible') refresh();
    };
    const listener = props.onListenForReminderOpen((reminder) => {
      if (!active || !hasCurrentConsent) return;
      const request = ++latestOpen;
      void (async () => {
        if (reminder.token && props.onFindReminderIntakeByToken) {
          const occurrence = await props.onFindReminderIntakeByToken(reminder.token);
          const navigation = useAppScreenStore.getState();
          if (!active || request !== latestOpen || navigation.screen === 'privacy') return;
          if (!occurrence.ok && occurrence.code === 'consent.required') {
            setHasCurrentConsent(false);
            setIntakeReminder(null);
            setReminderDetail(null);
            navigation.openPrivacy();
            return;
          }
          if (occurrence.ok) {
            const { scheduleId, plannedDate, plannedTime } = occurrence.value;
            setIntakeReminder({
              occurrence: { scheduleId, plannedDate, plannedTime },
              notice: 'Toma abierta desde el recordatorio. La notificación no registra una toma.',
            });
          } else {
            setIntakeReminder({ occurrence: null, notice: 'La toma ya no está disponible. Revisa el panel de hoy.' });
          }
          setReminderDetail(null);
          navigation.openToday();
          return;
        }
        const navigation = useAppScreenStore.getState();
        if (!active || request !== latestOpen || navigation.screen === 'privacy') return;
        setReminderDetail(null);
        setIntakeReminder({ occurrence: null, notice: 'Este recordatorio ya no está disponible. Revisa el panel de hoy.' });
        navigation.openToday();
      })();
    }).catch(() => undefined);

    void props.onRefreshReminders();
    document.addEventListener('visibilitychange', onVisible);
    window.addEventListener('focus', onVisible);
    return () => {
      active = false;
      stopWatching();
      document.removeEventListener('visibilitychange', onVisible);
      window.removeEventListener('focus', onVisible);
      void listener.then((remove) => remove?.()).catch(() => undefined);
    };
  }, [
    bootstrapped,
    hasCurrentConsent,
    props.onListenForReminderOpen,
    props.onRefreshReminders,
    props.onWatchReminderStatus,
  ]);

  function returnToConsent() {
    setHasCurrentConsent(false);
    setIntakeReminder(null);
    setReminderDetail(null);
    openPrivacy();
  }

  const scanTelemetry = {
    granted: scanTelemetryGranted,
    onGrant: async () => {
      const result = await props.onGrantScanTelemetryConsent();
      if (result.ok) setScanTelemetryGranted(result.value.granted);
      return result;
    },
    onWithdraw: async () => {
      const result = await props.onWithdrawScanTelemetryConsent();
      if (result.ok) setScanTelemetryGranted(result.value.granted);
      return result;
    },
  };

  const scanEvaluationImage = props.scanEvaluationImagesBuildEnabled
    ? {
        granted: scanEvaluationImageGranted,
        onGrant: async () => {
          const result = await props.onGrantScanEvaluationImageConsent();
          if (result.ok) setScanEvaluationImageGranted(result.value.granted);
          return result;
        },
        onWithdraw: async () => {
          const result = await props.onWithdrawScanEvaluationImageConsent();
          if (result.ok) setScanEvaluationImageGranted(result.value.granted);
          return result;
        },
      }
    : null;

  function finishLocalWipe() {
    setScanTelemetryGranted(false);
    setScanEvaluationImageGranted(false);
    returnToConsent();
  }

  if (!bootstrapped) {
    return (
      <main className="min-h-dvh bg-base-200 flex items-center justify-center p-6">
        <p className="text-base-content/80">Cargando…</p>
      </main>
    );
  }

  function reminderRefreshBanner(): ReactNode {
    if (reminderStatus?.ok !== false) {
      return null;
    }
    return (
      <aside className="alert alert-warning mx-auto mb-2 max-w-2xl" role="alert">
        <span>No se pudieron actualizar todos los recordatorios.</span>
        <button type="button" className="btn btn-sm" onClick={() => void props.onRefreshReminders()}>
          Reintentar
        </button>
      </aside>
    );
  }

  function withReminderStatus(page: ReactNode) {
    return (
      <>
        {reminderRefreshBanner()}
        {page}
      </>
    );
  }

  function withMainShell(page: ReactNode, options?: { showHeaderLogo?: boolean }) {
    return (
      <AppShell
        activeTab={activeTab()}
        onSelectTab={openTab}
        header={<AppHeader compactLogo showLogo={options?.showHeaderLogo ?? true} />}
      >
        {reminderRefreshBanner()}
        {page}
      </AppShell>
    );
  }

  const intakesProps =
    props.onFindDailyIntakes && props.onFindIntakeHistory && props.onFindIntakeSummary && props.onRecordIntake && props.onCorrectIntake
      ? {
          onFindDaily: props.onFindDailyIntakes,
          onFindHistory: props.onFindIntakeHistory,
          onFindSummary: props.onFindIntakeSummary,
          onRecord: props.onRecordIntake,
          onCorrect: props.onCorrectIntake,
          onFindProducts: props.onFindProducts,
          onFindSchedules: props.onFindSchedules,
          onRecordAsNeeded: props.onRecordAsNeededIntake,
          onPostponeReminderOccurrence: props.onPostponeReminderOccurrence,
          reminderPostponeAvailable: props.reminderPostponeAvailable ?? false,
          reminder: intakeReminder,
          foregroundVersion,
          onBuildMedicationReport: props.onBuildMedicationReport,
          onRenderMedicationReportPdf: props.onRenderMedicationReportPdf,
          onDownloadMedicationReportPdf: props.onDownloadMedicationReportPdf,
          onSaveMedicationReportPdf: props.onSaveMedicationReportPdf,
          onShareMedicationReportPdf: props.onShareMedicationReportPdf,
          medicationReportShareAvailable: props.medicationReportShareAvailable ?? false,
        }
      : null;

  if (screen === 'privacy') {
    return withReminderStatus(
      <PrivacyConsentScreen
        onGrantConsent={props.onGrantConsent}
        onConsentGranted={() => {
          setHasCurrentConsent(true);
          openToday();
        }}
        onOpenSettings={openSettings}
        scanTelemetry={scanTelemetry}
        scanEvaluationImage={scanEvaluationImage}
      />
    );
  }

  if (screen === 'privacy-info') {
    return withReminderStatus(
      <PrivacyConsentScreen
        mode="info"
        onBack={openSettings}
        scanTelemetry={scanTelemetry}
        scanEvaluationImage={scanEvaluationImage}
      />,
    );
  }

  const scanSessionProps: MedicineBoxScanScreenCallbacks = {
    recognitionAvailable: props.medicineBoxRecognitionAvailable,
    onOpenPrivacyInfo: openPrivacyInfo,
    onCaptureMedicineBoxImage: props.onCaptureMedicineBoxImage,
    onRecognizeMedicineBox: props.onRecognizeMedicineBox,
    onRecordScanTelemetry: props.onRecordScanTelemetry,
    onEnqueueScanEvaluationImage: props.onEnqueueScanEvaluationImage,
    onDiscardMedicineBoxImage: props.onDiscardMedicineBoxImage,
    onFindCimaMedicinesForLabel: props.onFindCimaMedicinesForLabel,
    onTryRestoreMedicineBoxPreview: props.onTryRestoreMedicineBoxPreview,
  };

  if (screen === 'medication') {
    return withMainShell(
      <ProductsScreen
        onOpenSchedules={openSchedules}
        onFindProducts={props.onFindProducts}
        onRegisterProduct={props.onRegisterProduct}
        onEditProduct={props.onEditProduct}
        onDeactivateProduct={props.onDeactivateProduct}
        onDeleteProduct={props.onDeleteProduct}
        scan={scanSessionProps}
        onOpenVademecumWithNregistro={openVademecumWithNregistro}
      />,
      { showHeaderLogo: false },
    );
  }

  if (screen === 'vademecum') {
    return withMainShell(
      <VademecumScreen
        onFindCimaMedicines={props.onFindCimaMedicines}
        onFindCimaMedicine={props.onFindCimaMedicine}
        onRegisterProductFromCima={props.onRegisterProductFromCima}
        scan={scanSessionProps}
        onOpenProductsWithDraft={openProductsWithDraft}
      />,
    );
  }

  if (screen === 'schedules') {
    return withMainShell(
      <SchedulesScreen
        onBack={openMedication}
        onFindProducts={props.onFindProducts}
        onFindSchedules={props.onFindSchedules}
        onRegisterSchedule={props.onRegisterSchedule}
        onEditSchedule={props.onEditSchedule}
        onPauseSchedule={props.onPauseSchedule}
        onResumeSchedule={props.onResumeSchedule}
        onDeleteSchedule={props.onDeleteSchedule}
        onFinalizeSchedule={props.onFinalizeSchedule}
      />,
      { showHeaderLogo: false },
    );
  }

  if (screen === 'settings') {
    return hasCurrentConsent
      ? withMainShell(
          <SettingsScreen
            onOpenPrivacyInfo={openPrivacyInfo}
            onWithdrawConsent={props.onWithdrawConsent}
            onWipeLocalData={props.onWipeLocalData}
            onConsentWithdrawn={returnToConsent}
            onDataWiped={finishLocalWipe}
            scanTelemetry={scanTelemetry}
        scanEvaluationImage={scanEvaluationImage}
            reminders={{ status: reminderStatus, onRequest: props.onRequestReminderPermission }}
          />,
        )
      : withReminderStatus(
          <SettingsScreen
            onOpenPrivacyInfo={openPrivacyInfo}
            onWithdrawConsent={props.onWithdrawConsent}
            onWipeLocalData={props.onWipeLocalData}
            onBack={openPrivacy}
            backToPrivacy
            onConsentWithdrawn={returnToConsent}
            onDataWiped={finishLocalWipe}
            scanTelemetry={scanTelemetry}
        scanEvaluationImage={scanEvaluationImage}
          />,
        );
  }

  if (screen === 'reminder') {
    return withReminderStatus(
      <main className="min-h-dvh bg-base-200 p-6">
        <article className="card mx-auto w-full max-w-md border border-base-300 bg-base-100 shadow-sm">
          <div className="card-body space-y-4">
            <h1 className="card-title text-2xl text-primary">Recordatorio de pauta</h1>
            {reminderDetail ? (
              <>
                <p className="text-lg font-semibold">{reminderDetail.productName}</p>
                <p>Dosis registrada {reminderDetail.doseAmount} {reminderDetail.doseUnit}</p>
                <p className="text-sm">La notificación no registra una toma. Revisa el panel diario y decide qué anotar.</p>
                <button type="button" className="btn btn-primary w-full" onClick={() => { setReminderDetail(null); openToday(); }}>Abrir panel de hoy</button>
              </>
            ) : (
              <>
                <p>Este recordatorio ya no está disponible. Puedes revisar el panel de hoy y decidir qué registrar.</p>
                <button type="button" className="btn btn-primary w-full" onClick={() => openToday()}>Abrir panel de hoy</button>
              </>
            )}
            <button
              type="button"
              className="btn btn-ghost w-full"
              onClick={() => {
                setReminderDetail(null);
                openToday();
              }}
            >
              Ir a Hoy
            </button>
          </div>
        </article>
      </main>,
    );
  }

  if (screen === 'today' && intakesProps) {
    return withMainShell(<IntakesScreen {...intakesProps} panel="today" />);
  }

  if (screen === 'history' && intakesProps) {
    return withMainShell(<IntakesScreen {...intakesProps} panel="history" />);
  }

  return withMainShell(
    intakesProps ? (
      <IntakesScreen {...intakesProps} panel="today" />
    ) : (
      <main className="w-full min-h-0 bg-base-200 p-6">
        <p className="text-base-content/80">No se pudo cargar el panel.</p>
      </main>
    ),
  );
}
