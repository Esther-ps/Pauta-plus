import { useState } from 'react';
import type { Result } from '../../application/result.js';
import type { ScanTelemetryConsentView } from '../../application/consent/scan-telemetry-consent-view.js';

export type ScanTelemetryToggleProps = {
  title: string;
  body: string;
  properties?: string;
  toggleLabel: string;
  granted: boolean;
  onGrant: () => Promise<Result<ScanTelemetryConsentView>>;
  onWithdraw: () => Promise<Result<ScanTelemetryConsentView>>;
};

export function ScanTelemetryToggle({
  title,
  body,
  properties,
  toggleLabel,
  granted,
  onGrant,
  onWithdraw,
}: ScanTelemetryToggleProps) {
  const [busy, setBusy] = useState(false);

  return (
    <section className="space-y-2" aria-labelledby="scan-telemetry-title">
      <h2 id="scan-telemetry-title">{title}</h2>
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
