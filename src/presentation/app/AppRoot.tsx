import { useEffect, useState } from 'react';
import type { Result } from '../../application/result.js';
import type { ConsentStatusView } from '../../application/consent/consent-view.js';
import type { ProductView } from '../../application/products/product-view.js';
import type { RegisterProductCommand } from '../../application/products/register-product.js';
import type { EditProductCommand } from '../../application/products/edit-product.js';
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

  useEffect(() => {
    void (async () => {
      const status = await props.onFindConsentStatus();
      if (status.ok && status.value.granted) {
        openHome();
      } else {
        openPrivacy();
      }
      setBootstrapped(true);
    })();
  }, []);

  if (!bootstrapped) {
    return (
      <main className="min-h-dvh bg-base-200 flex items-center justify-center p-6">
        <p className="text-base-content/80">Cargando…</p>
      </main>
    );
  }

  if (screen === 'privacy') {
    return (
      <PrivacyConsentScreen
        onGrantConsent={props.onGrantConsent}
        onConsentGranted={openHome}
      />
    );
  }

  if (screen === 'privacy-info') {
    return <PrivacyConsentScreen mode="info" onBack={openSettings} />;
  }

  if (screen === 'products') {
    return (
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
    return (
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
    return (
      <SettingsScreen
        onOpenPrivacyInfo={openPrivacyInfo}
        onWithdrawConsent={props.onWithdrawConsent}
        onWipeLocalData={props.onWipeLocalData}
        onBack={openHome}
        onConsentWithdrawn={openPrivacy}
        onDataWiped={openPrivacy}
      />
    );
  }

  return (
    <HomeScreen
      onScheduleProbe={props.onScheduleProbe}
      onCancelProbe={props.onCancelProbe}
      onOpenProducts={openProducts}
      onOpenSchedules={openSchedules}
      onOpenSettings={openSettings}
    />
  );
}
