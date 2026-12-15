import { useState } from 'react';
import type { Result } from '../../application/result.js';
import type { ScanEvaluationImageConsentView } from '../../application/consent/scan-evaluation-image-consent-view.js';

export type ScanEvaluationImageToggleProps = {
  title: string;
  body: string;
  properties?: string;
  toggleLabel: string;
  granted: boolean;
  onGrant: () => Promise<Result<ScanEvaluationImageConsentView>>;
  onWithdraw: () => Promise<Result<ScanEvaluationImageConsentView>>;
};

export function ScanEvaluationImageToggle({
  title,
  body,
  properties,
  toggleLabel,
  granted,
  onGrant,
  onWithdraw,
}: ScanEvaluationImageToggleProps) {
  const [busy, setBusy] = useState(false);

  return (
    <section className="space-y-2" aria-labelledby="scan-evaluation-image-title">
      <h2 id="scan-evaluation-image-title" className="text-lg font-semibold text-base-content">
        {title}
      </h2>
      <p className="text-sm text-base-content/80">{body}</p>
      {properties ? <p className="text-sm text-base-content/80">{properties}</p> : null}
      <label className="flex items-start gap-3">
        <input
          type="checkbox"
          className="toggle toggle-primary mt-1"
          checked={granted}
          disabled={busy}
          onChange={(event) => {
            const next = event.target.checked;
            setBusy(true);
            void (next ? onGrant() : onWithdraw()).finally(() => setBusy(false));
          }}
        />
        <span className="text-sm text-base-content">{toggleLabel}</span>
      </label>
    </section>
  );
}