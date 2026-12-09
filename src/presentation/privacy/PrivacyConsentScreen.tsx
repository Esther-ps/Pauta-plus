import type { Result } from '../../application/result.js';
import type { ConsentStatusView } from '../../application/consent/consent-view.js';
import {
  PRIVACY_CONSENT_LABEL,
  PRIVACY_INTRO,
  PRIVACY_NOTE,
  PRIVACY_RIGHTS,
  PRIVACY_TITLE,
} from './privacy-content.js';

export type PrivacyConsentScreenProps = {
  onGrantConsent: () => Promise<Result<ConsentStatusView>>;
  onConsentGranted: () => void;
};

export function PrivacyConsentScreen({
  onGrantConsent,
  onConsentGranted,
}: PrivacyConsentScreenProps) {
  return (
    <main className="min-h-dvh bg-base-200 flex flex-col items-center justify-center p-6">
      <article className="card w-full max-w-md bg-base-100 shadow-sm border border-base-300">
        <div className="card-body space-y-4">
          <h1 className="card-title text-2xl text-primary">{PRIVACY_TITLE}</h1>
          <p className="text-base text-base-content">{PRIVACY_INTRO}</p>
          <p className="text-base text-base-content">{PRIVACY_RIGHTS}</p>
          <p className="text-sm text-base-content/80">{PRIVACY_NOTE}</p>
          <button
            type="button"
            className="btn btn-primary w-full"
            onClick={() => {
              void (async () => {
                const result = await onGrantConsent();
                if (result.ok && result.value.granted) {
                  onConsentGranted();
                }
              })();
            }}
          >
            {PRIVACY_CONSENT_LABEL}
          </button>
        </div>
      </article>
    </main>
  );
}