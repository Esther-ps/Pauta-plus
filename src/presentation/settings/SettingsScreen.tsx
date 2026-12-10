import type { Result } from '../../application/result.js';
import type { ConsentStatusView } from '../../application/consent/consent-view.js';
import {
  BACK_HOME_LABEL,
  OPEN_PRIVACY_INFO_LABEL,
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
  onBack: () => void;
  onConsentWithdrawn: () => void;
  onDataWiped: () => void;
};

export function SettingsScreen({
  onOpenPrivacyInfo,
  onWithdrawConsent,
  onWipeLocalData,
  onBack,
  onConsentWithdrawn,
  onDataWiped,
}: SettingsScreenProps) {
  return (
    <main className="min-h-dvh bg-base-200 p-6">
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

          <button type="button" className="btn btn-ghost w-full" onClick={onBack}>
            {BACK_HOME_LABEL}
          </button>
        </div>
      </article>
    </main>
  );
}
