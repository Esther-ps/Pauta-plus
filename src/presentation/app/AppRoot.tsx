import { useEffect, useState, type ReactNode } from 'react';
import type { Result } from '../../application/result.js';
import type { ConsentStatusView } from '../../application/consent/consent-view.js';
import type { ProductView } from '../../application/products/product-view.js';
import type { RegisterProductCommand } from '../../application/products/register-product.js';
import type { EditProductCommand } from '../../application/products/edit-product.js';
import type { ReminderStatus } from '../../application/notifications/reconcile-schedule-reminders.js';
import type { ScheduleReminderDetail } from '../../application/notifications/find-schedule-reminder-detail.js';
import type { ProbeAction } from '../home/HomeScreen.js';
import { HomeScreen } from '../home/HomeScreen.js';
import { useAppScreenStore } from '../navigation/app-screen-store.js';
import { PrivacyConsentScreen } from '../privacy/PrivacyConsentScreen.js';
import { ProductsScreen } from '../products/ProductsScreen.js';
import { SchedulesScreen, type ScheduleActions } from '../schedules/SchedulesScreen.js';
import { SettingsScreen } from '../settings/SettingsScreen.js';

export type AppRootProps = ScheduleActions & {
  onFindConsentStatus: () => Promise<Result<ConsentStatusView>>;
  onGrantConsent: () => Promise<Result<ConsentStatusView>>;
  onWithdrawConsent: () => Promise<Result<ConsentStatusView>>;
  onWipeLocalData: () => Promise<Result<null>>;
  onFindProducts: () => Promise<Result<ProductView[]>>;
  onRegisterProduct: (command: RegisterProductCommand) => Promise<Result<ProductView>>;
  onEditProduct: (command: EditProductCommand) => Promise<Result<ProductView>>;
  onDeactivateProduct: (command: { id: string }) => Promise<Result<ProductView>>;
  onDeleteProduct: (command: { id: string }) => Promise<Result<ProductView>>;
  onRefreshReminders: () => Promise<void>;
  onRequestReminderPermission: () => Promise<void>;
  onWatchReminderStatus: (listener: (status: Result<ReminderStatus>) => void) => () => void;
  onListenForReminderOpen: (listener: (scheduleId: string) => void) => Promise<() => Promise<void>>;
  onFindReminderDetail: (scheduleId: string) => Promise<Result<ScheduleReminderDetail>>;
  onScheduleProbe: ProbeAction;
  onCancelProbe: ProbeAction;
};

export function AppRoot(props: AppRootProps) {
  const screen = useAppScreenStore((state) => state.screen);
  const openHome = useAppScreenStore((state) => state.openHome);
  const openPrivacy = useAppScreenStore((state) => state.openPrivacy);
  const openPrivacyInfo = useAppScreenStore((state) => state.openPrivacyInfo);
  const openProducts = useAppScreenStore((state) => state.openProducts);
  const openSchedules = useAppScreenStore((state) => state.openSchedules);
  const openSettings = useAppScreenStore((state) => state.openSettings);
  const [bootstrapped, setBootstrapped] = useState(false);
  const [reminderStatus, setReminderStatus] = useState<Result<ReminderStatus> | null>(null);
  const [reminderDetail, setReminderDetail] = useState<ScheduleReminderDetail | null>(null);

  useEffect(() => {
    let active = true;
    void (async () => {
      const status = await props.onFindConsentStatus();
      if (!active) return;
      if (status.ok && status.value.granted) {
        openHome();
      } else {
        openPrivacy();
      }
      setBootstrapped(true);
    })();
    return () => { active = false; };
  }, [props.onFindConsentStatus, openHome, openPrivacy]);

  useEffect(() => {
    if (!bootstrapped) return;
    let active = true;
    let latestOpen = 0;
    const stopWatching = props.onWatchReminderStatus(setReminderStatus);
    const refresh = () => { void props.onRefreshReminders(); };
    const onVisible = () => {
      if (document.visibilityState === 'visible') refresh();
    };
    const listener = props.onListenForReminderOpen((scheduleId) => {
      if (!active || useAppScreenStore.getState().screen === 'privacy') return;
      const request = ++latestOpen;
      void (async () => {
        const detail = await props.onFindReminderDetail(scheduleId);
        const navigation = useAppScreenStore.getState();
        if (!active || request !== latestOpen || navigation.screen === 'privacy') return;
        if (!detail.ok && detail.code === 'consent.required') {
          setReminderDetail(null);
          navigation.openPrivacy();
          return;
        }
        setReminderDetail(detail.ok ? detail.value : null);
        navigation.setScreen('reminder');
      })();
    }).catch(() => undefined);

    refresh();
    document.addEventListener('visibilitychange', onVisible);
    window.addEventListener('focus', refresh);
    return () => {
      active = false;
      stopWatching();
      document.removeEventListener('visibilitychange', onVisible);
      window.removeEventListener('focus', refresh);
      void listener.then((remove) => remove?.()).catch(() => undefined);
    };
  }, [
    bootstrapped,
    props.onFindReminderDetail,
    props.onListenForReminderOpen,
    props.onRefreshReminders,
    props.onWatchReminderStatus,
  ]);

  if (!bootstrapped) {
    return (
      <main className="min-h-dvh bg-base-200 flex items-center justify-center p-6">
        <p className="text-base-content/80">Cargando…</p>
      </main>
    );
  }

  function withReminderStatus(page: ReactNode) {
    return (
      <>
        {reminderStatus?.ok === false && (
          <aside className="alert alert-warning mx-auto max-w-md" role="alert">
            <span>No se pudieron actualizar todos los recordatorios.</span>
            <button type="button" className="btn btn-sm" onClick={() => void props.onRefreshReminders()}>
              Reintentar
            </button>
          </aside>
        )}
        {page}
      </>
    );
  }

  if (screen === 'privacy') {
    return withReminderStatus(
      <PrivacyConsentScreen
        onGrantConsent={props.onGrantConsent}
        onConsentGranted={openHome}
      />
    );
  }

  if (screen === 'privacy-info') {
    return withReminderStatus(<PrivacyConsentScreen mode="info" onBack={openSettings} />);
  }

  if (screen === 'products') {
    return withReminderStatus(
      <ProductsScreen
        onBack={openHome}
        onFindProducts={props.onFindProducts}
        onRegisterProduct={props.onRegisterProduct}
        onEditProduct={props.onEditProduct}
        onDeactivateProduct={props.onDeactivateProduct}
        onDeleteProduct={props.onDeleteProduct}
      />
    );
  }

  if (screen === 'schedules') {
    return withReminderStatus(
      <SchedulesScreen
        onBack={openHome}
        onFindProducts={props.onFindProducts}
        onFindSchedules={props.onFindSchedules}
        onRegisterSchedule={props.onRegisterSchedule}
        onEditSchedule={props.onEditSchedule}
        onPauseSchedule={props.onPauseSchedule}
        onResumeSchedule={props.onResumeSchedule}
        onDeleteSchedule={props.onDeleteSchedule}
      />
    );
  }

  if (screen === 'settings') {
    return withReminderStatus(
      <SettingsScreen
        onOpenPrivacyInfo={openPrivacyInfo}
        onWithdrawConsent={props.onWithdrawConsent}
        onWipeLocalData={props.onWipeLocalData}
        onBack={openHome}
        onConsentWithdrawn={openPrivacy}
        onDataWiped={openPrivacy}
        reminders={{ status: reminderStatus, onRequest: props.onRequestReminderPermission }}
      />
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
              </>
            ) : (
              <p>Este recordatorio ya no está disponible.</p>
            )}
            <button
              type="button"
              className="btn btn-ghost w-full"
              onClick={() => {
                setReminderDetail(null);
                openHome();
              }}
            >
              Volver al inicio
            </button>
          </div>
        </article>
      </main>,
    );
  }

  return withReminderStatus(
    <HomeScreen
      onScheduleProbe={props.onScheduleProbe}
      onCancelProbe={props.onCancelProbe}
      onOpenProducts={openProducts}
      onOpenSchedules={openSchedules}
      onOpenSettings={openSettings}
    />
  );
}
