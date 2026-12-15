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
      <h2 id="scan-evaluation-image-title">{title}</h2>
      <p className="pauta-text-support">{body}</p>
      {properties ? <p className="pauta-text-support">{properties}</p> : null}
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
        <span className="pauta-text-body">{toggleLabel}</span>
      </label>
    </section>
  );
}