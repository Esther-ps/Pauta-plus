import type { Result } from '../../application/result.js';
import type { ConsentStatusView } from '../../application/consent/consent-view.js';
import type { ScanEvaluationImageConsentView } from '../../application/consent/scan-evaluation-image-consent-view.js';
import type { ScanTelemetryConsentView } from '../../application/consent/scan-telemetry-consent-view.js';
import { PautaLogo } from '../brand/PautaLogo.js';
import { ScanEvaluationImageToggle } from './ScanEvaluationImageToggle.js';
import { ScanTelemetryToggle } from './ScanTelemetryToggle.js';
import {
  PRIVACY_BACK_TO_SETTINGS_LABEL,
  PRIVACY_CONSENT_LABEL,
  PRIVACY_INTAKES,
  PRIVACY_INTRO,
  PRIVACY_NOTE,
  PRIVACY_OPEN_SETTINGS_LABEL,
  PRIVACY_REMINDERS,
  PRIVACY_RIGHTS,
  PRIVACY_SCAN_TELEMETRY_BODY,
  PRIVACY_SCAN_TELEMETRY_PROPERTIES,
  PRIVACY_SCAN_TELEMETRY_TITLE,
  PRIVACY_SCAN_TELEMETRY_TOGGLE,
  PRIVACY_SCAN_EVALUATION_IMAGE_BODY,
  PRIVACY_SCAN_EVALUATION_IMAGE_PROPERTIES,
  PRIVACY_SCAN_EVALUATION_IMAGE_TITLE,
  PRIVACY_SCAN_EVALUATION_IMAGE_TOGGLE,
  PRIVACY_TITLE,
} from './privacy-content.js';

type ScanTelemetryControls = {
  granted: boolean;
  onGrant: () => Promise<Result<ScanTelemetryConsentView>>;
  onWithdraw: () => Promise<Result<ScanTelemetryConsentView>>;
};

type ScanEvaluationImageControls = {
  granted: boolean;
  onGrant: () => Promise<Result<ScanEvaluationImageConsentView>>;
  onWithdraw: () => Promise<Result<ScanEvaluationImageConsentView>>;
};

export type PrivacyConsentScreenProps =
  | {
      mode?: 'consent';
      onGrantConsent: () => Promise<Result<ConsentStatusView>>;
      onConsentGranted: () => void;
      onOpenSettings?: () => void;
      scanTelemetry: ScanTelemetryControls;
      scanEvaluationImage?: ScanEvaluationImageControls | null;
    }
  | {
      mode: 'info';
      onBack: () => void;
      scanTelemetry: ScanTelemetryControls;
      scanEvaluationImage?: ScanEvaluationImageControls | null;
    };

export function PrivacyConsentScreen(props: PrivacyConsentScreenProps) {
  return (
    <main className="min-h-dvh bg-base-200 flex flex-col items-center justify-center p-6">
      <div className="mb-6">
        <PautaLogo variant="stacked" />
      </div>
      <article className="card w-full max-w-md bg-base-100 shadow-sm border border-base-300">
        <div className="card-body space-y-4">
          <h1 className="card-title text-2xl text-primary">{PRIVACY_TITLE}</h1>
          <p className="text-base text-base-content">{PRIVACY_INTRO}</p>
          <p className="text-base text-base-content">{PRIVACY_INTAKES}</p>
          <p className="text-base text-base-content">{PRIVACY_RIGHTS}</p>
          <p className="text-base text-base-content">{PRIVACY_REMINDERS}</p>
          <p className="text-sm text-base-content/80">{PRIVACY_NOTE}</p>
          <ScanTelemetryToggle
            title={PRIVACY_SCAN_TELEMETRY_TITLE}
            body={PRIVACY_SCAN_TELEMETRY_BODY}
            properties={PRIVACY_SCAN_TELEMETRY_PROPERTIES}
            toggleLabel={PRIVACY_SCAN_TELEMETRY_TOGGLE}
            granted={props.scanTelemetry.granted}
            onGrant={props.scanTelemetry.onGrant}
            onWithdraw={props.scanTelemetry.onWithdraw}
          />
          {props.scanEvaluationImage ? (
            <ScanEvaluationImageToggle
              title={PRIVACY_SCAN_EVALUATION_IMAGE_TITLE}
              body={PRIVACY_SCAN_EVALUATION_IMAGE_BODY}
              properties={PRIVACY_SCAN_EVALUATION_IMAGE_PROPERTIES}
              toggleLabel={PRIVACY_SCAN_EVALUATION_IMAGE_TOGGLE}
              granted={props.scanEvaluationImage.granted}
              onGrant={props.scanEvaluationImage.onGrant}
              onWithdraw={props.scanEvaluationImage.onWithdraw}
            />
          ) : null}
          {props.mode === 'info' ? (
            <button type="button" className="btn btn-ghost w-full" onClick={props.onBack}>
              {PRIVACY_BACK_TO_SETTINGS_LABEL}
            </button>
          ) : (
            <button
              type="button"
              className="btn btn-primary w-full"
              onClick={() => {
                void (async () => {
                  const result = await props.onGrantConsent();
                  if (result.ok && result.value.granted) {
                    props.onConsentGranted();
                  }
                })();
              }}
            >
              {PRIVACY_CONSENT_LABEL}
            </button>
          )}
          {props.mode !== 'info' && props.onOpenSettings && (
            <button type="button" className="btn btn-ghost w-full" onClick={props.onOpenSettings}>
              {PRIVACY_OPEN_SETTINGS_LABEL}
            </button>
          )}
        </div>
      </article>
    </main>
  );
}
