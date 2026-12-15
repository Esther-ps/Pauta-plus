import { useState } from 'react';
import type { Result } from '../../application/result.js';
import type { ConsentStatusView } from '../../application/consent/consent-view.js';
import type { ReminderStatus } from '../../application/notifications/reconcile-schedule-reminders.js';
import type { ScanEvaluationImageConsentView } from '../../application/consent/scan-evaluation-image-consent-view.js';
import type { ScanTelemetryConsentView } from '../../application/consent/scan-telemetry-consent-view.js';
import { ScanEvaluationImageToggle } from '../privacy/ScanEvaluationImageToggle.js';
import { ScanTelemetryToggle } from '../privacy/ScanTelemetryToggle.js';
import {
  BACK_HOME_LABEL,
  OPEN_PRIVACY_INFO_LABEL,
  SETTINGS_SCAN_TELEMETRY_HELP,
  SETTINGS_SCAN_TELEMETRY_TITLE,
  SETTINGS_SCAN_TELEMETRY_TOGGLE,
  SETTINGS_SCAN_EVALUATION_IMAGE_HELP,
  SETTINGS_SCAN_EVALUATION_IMAGE_TITLE,
  SETTINGS_SCAN_EVALUATION_IMAGE_TOGGLE,
  SETTINGS_TITLE,
  WIPE_CONFIRM_MESSAGE,
  WIPE_DATA_HELP,
  WIPE_DATA_LABEL,
  WITHDRAW_CONSENT_HELP,
  WITHDRAW_CONSENT_LABEL,
} from './settings-content.js';

export type SettingsScreenProps = {
  onOpenPrivacyInfo: () => void;
  onWithdrawConsent: () => Promise<Result<ConsentStatusView>>;
  onWipeLocalData: () => Promise<Result<null>>;
  onBack?: () => void;
  backToPrivacy?: boolean;
  onConsentWithdrawn: () => void;
  onDataWiped: () => void;
  reminders?: {
    status: Result<ReminderStatus> | null;
    onRequest: () => Promise<void>;
  };
  scanTelemetry: {
    granted: boolean;
    onGrant: () => Promise<Result<ScanTelemetryConsentView>>;
    onWithdraw: () => Promise<Result<ScanTelemetryConsentView>>;
  };
  scanEvaluationImage?: {
    granted: boolean;
    onGrant: () => Promise<Result<ScanEvaluationImageConsentView>>;
    onWithdraw: () => Promise<Result<ScanEvaluationImageConsentView>>;
  } | null;
};

export function SettingsScreen({
  onOpenPrivacyInfo,
  onWithdrawConsent,
  onWipeLocalData,
  onBack,
  backToPrivacy,
  onConsentWithdrawn,
  onDataWiped,
  reminders,
  scanTelemetry,
  scanEvaluationImage,
}: SettingsScreenProps) {
  const [requestingPermission, setRequestingPermission] = useState(false);
  const reminderStatus = reminders?.status?.ok ? reminders.status.value : null;

  return (
    <main className="w-full min-h-0 bg-base-200 p-6 pb-4">
      <article className="card mx-auto w-full max-w-md bg-base-100 shadow-sm border border-base-300">
        <div className="card-body space-y-4">
          <h1 className="card-title text-2xl text-primary">{SETTINGS_TITLE}</h1>

          <button
            type="button"
            className="btn btn-outline btn-secondary w-full"
            onClick={onOpenPrivacyInfo}
          >
            {OPEN_PRIVACY_INFO_LABEL}
          </button>

          {reminders && (
            <section className="space-y-2" aria-labelledby="reminders-title">
              <h2 id="reminders-title" className="text-lg font-semibold">Recordatorios</h2>
              <div className="space-y-2 text-sm text-base-content/80" role="status">
                {!reminders.status && <p>Comprobando los permisos de notificaciones…</p>}
                {reminderStatus?.availability === 'unsupported' && (
                  <p>Los recordatorios de pauta+ están disponibles en Android.</p>
                )}
                {reminderStatus?.availability === 'consent-required' && (
                  <p>Activa el consentimiento en pauta+ para programar los recordatorios.</p>
                )}
                {reminderStatus?.availability === 'prompt' && (
                  <p>Permite las notificaciones para recibir avisos a las horas de tus pautas activas.</p>
                )}
                {reminderStatus?.availability === 'denied' && (
                  <p>
                    Las notificaciones están desactivadas. Puedes activarlas en Ajustes de Android,
                    en Aplicaciones → pauta+ → Notificaciones.
                  </p>
                )}
                {reminderStatus?.availability === 'enabled' && (
                  <>
                    <p>Notificaciones permitidas.</p>
                    {!reminderStatus.exact && (
                      <p>
                        Android puede retrasar los avisos. Puedes comprobar el permiso de alarmas
                        exactas en Ajustes de Android.
                      </p>
                    )}
                  </>
                )}
              </div>
              {reminderStatus?.availability === 'prompt' && (
                <button
                  type="button"
                  className="btn btn-outline btn-secondary w-full"
                  disabled={requestingPermission}
                  onClick={() => {
                    setRequestingPermission(true);
                    void reminders.onRequest().finally(() => setRequestingPermission(false));
                  }}
                >
                  Permitir notificaciones
                </button>
              )}
            </section>
          )}

          <ScanTelemetryToggle
            title={SETTINGS_SCAN_TELEMETRY_TITLE}
            body={SETTINGS_SCAN_TELEMETRY_HELP}
            toggleLabel={SETTINGS_SCAN_TELEMETRY_TOGGLE}
            granted={scanTelemetry.granted}
            onGrant={scanTelemetry.onGrant}
            onWithdraw={scanTelemetry.onWithdraw}
          />

          {scanEvaluationImage ? (
            <ScanEvaluationImageToggle
              title={SETTINGS_SCAN_EVALUATION_IMAGE_TITLE}
              body={SETTINGS_SCAN_EVALUATION_IMAGE_HELP}
              toggleLabel={SETTINGS_SCAN_EVALUATION_IMAGE_TOGGLE}
              granted={scanEvaluationImage.granted}
              onGrant={scanEvaluationImage.onGrant}
              onWithdraw={scanEvaluationImage.onWithdraw}
            />
          ) : null}

          <section className="space-y-2">
            <p className="text-sm text-base-content/80">{WITHDRAW_CONSENT_HELP}</p>
            <button
              type="button"
              className="btn btn-outline btn-secondary w-full"
              onClick={() => {
                void (async () => {
                  const result = await onWithdrawConsent();
                  if (result.ok) {
                    onConsentWithdrawn();
                  }
                })();
              }}
            >
              {WITHDRAW_CONSENT_LABEL}
            </button>
          </section>

          <section className="space-y-2">
            <p className="text-sm text-base-content/80">{WIPE_DATA_HELP}</p>
            <button
              type="button"
              className="btn btn-error btn-outline w-full"
              onClick={() => {
                if (!globalThis.confirm?.(WIPE_CONFIRM_MESSAGE)) {
                  return;
                }
                void (async () => {
                  const result = await onWipeLocalData();
                  if (result.ok) {
                    onDataWiped();
                  }
                })();
              }}
            >
              {WIPE_DATA_LABEL}
            </button>
          </section>

          {onBack ? (
            <button type="button" className="btn btn-ghost w-full" onClick={onBack}>
              {backToPrivacy ? 'Volver a Privacidad' : BACK_HOME_LABEL}
            </button>
          ) : null}
        </div>
      </article>
    </main>
  );
}
