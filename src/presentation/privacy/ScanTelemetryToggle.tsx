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
      <h2 id="scan-telemetry-title" className="text-lg font-semibold text-base-content">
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
