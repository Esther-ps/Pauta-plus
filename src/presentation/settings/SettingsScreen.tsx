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
  platform?: 'android' | 'ios' | 'web';
  reminders?: {
    status: Result<ReminderStatus> | null;
    onRequest: () => Promise<void>;
    platform?: 'android' | 'ios' | 'web';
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
  platform,
}: SettingsScreenProps) {
  const [requestingPermission, setRequestingPermission] = useState(false);
  const reminderStatus = reminders?.status?.ok ? reminders.status.value : null;
  const reminderPlatform = platform ?? reminders?.platform ?? 'android';

  return (
    <main className="w-full min-h-0 bg-base-200">
      <article className="pauta-page mx-auto space-y-4">
        <header className="pauta-screen-header">
          <h1 className="pauta-text-screen-title">{SETTINGS_TITLE}</h1>
        </header>

        <div className="pauta-panel pauta-stack-4">
          <button type="button" className="pauta-btn-secondary w-full" onClick={onOpenPrivacyInfo}>
            {OPEN_PRIVACY_INFO_LABEL}
          </button>

          {reminders ? (
            <section className="space-y-2" aria-labelledby="reminders-title">
              <h2 id="reminders-title">Recordatorios</h2>
              <div className="pauta-text-support space-y-2" role="status">
                {!reminders.status && <p>Comprobando los permisos de notificaciones…</p>}
                {reminderStatus?.availability === 'unsupported' && (
                  <p>El navegador no programa estos avisos.</p>
                )}
                {reminderStatus?.availability === 'consent-required' && (
                  <p>Activa el consentimiento en pauta+ para programar los recordatorios.</p>
                )}
                {reminderStatus?.availability === 'prompt' && (
                  <p>Permite las notificaciones para recibir avisos a las horas de tus pautas activas.</p>
                )}
                {reminderStatus?.availability === 'denied' && reminderPlatform === 'ios' && (
                  <p>
                    Las notificaciones están desactivadas. No queda ningún aviso de pauta programado. Puedes activarlas
                    en Ajustes del iPhone, en Notificaciones, pauta+.
                  </p>
                )}
                {reminderStatus?.availability === 'denied' && reminderPlatform !== 'ios' && (
                  <p>
                    Las notificaciones están desactivadas. Puedes activarlas en Ajustes de Android, en Aplicaciones →
                    pauta+ → Notificaciones.
                  </p>
                )}
                {reminderStatus?.availability === 'enabled' ? (
                  <>
                    <p>Notificaciones permitidas.</p>
                    {reminderPlatform === 'ios' ? (
                      <p>
                        Las pautas diarias y semanales sin fecha de fin, ya empezadas, se repiten en el iPhone aunque no
                        abras la aplicación. Una toma de una sola vez, una pauta con fecha de fin o un ciclo solo cubre las
                        próximas ocurrencias que caben en la cola.
                      </p>
                    ) : null}
                    {reminderStatus.limited ? (
                      <p>
                        {reminderPlatform === 'ios'
                          ? 'La cola de avisos sueltos está llena. Esas ocurrencias llegan hasta el último aviso ya programado; el resto se intenta al abrir la aplicación.'
                          : 'No caben más avisos en este momento. El resto se intentará al volver a abrir la aplicación.'}
                      </p>
                    ) : null}
                    {reminderPlatform === 'android' && !reminderStatus.exact ? (
                      <p>
                        Android puede retrasar los avisos. Puedes comprobar el permiso de alarmas exactas en Ajustes de
                        Android.
                      </p>
                    ) : null}
                  </>
                ) : null}
              </div>
              {reminderStatus?.availability === 'prompt' ? (
                <button
                  type="button"
                  className="pauta-btn-primary w-full"
                  disabled={requestingPermission}
                  onClick={() => {
                    setRequestingPermission(true);
                    void reminders.onRequest().finally(() => setRequestingPermission(false));
                  }}
                >
                  Permitir notificaciones
                </button>
              ) : null}
            </section>
          ) : null}

          {reminderPlatform !== 'ios' ? (
            <ScanTelemetryToggle
              title={SETTINGS_SCAN_TELEMETRY_TITLE}
              body={SETTINGS_SCAN_TELEMETRY_HELP}
              toggleLabel={SETTINGS_SCAN_TELEMETRY_TOGGLE}
              granted={scanTelemetry.granted}
              onGrant={scanTelemetry.onGrant}
              onWithdraw={scanTelemetry.onWithdraw}
            />
          ) : null}

          {reminderPlatform !== 'ios' && scanEvaluationImage ? (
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
            <p className="pauta-text-support">{WITHDRAW_CONSENT_HELP}</p>
            <button
              type="button"
              className="pauta-btn-secondary w-full"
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
            <p className="pauta-text-support">{WIPE_DATA_HELP}</p>
            <button
              type="button"
              className="pauta-btn-danger w-full"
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
            <button type="button" className="pauta-btn-ghost w-full" onClick={onBack}>
              {backToPrivacy ? 'Volver a Privacidad' : BACK_HOME_LABEL}
            </button>
          ) : null}
        </div>
      </article>
    </main>
  );
}