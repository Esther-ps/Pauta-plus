import { createGrantedOptionalConsent } from '../../domain/consent/optional-consent-record.js';
import type { OptionalConsentRepository } from '../../domain/consent/optional-consent-repository.js';
import { SCAN_TELEMETRY_PURPOSE_KEY } from '../../domain/consent/scan-telemetry-purpose.js';
import { technicalUnexpected, type Result } from '../result.js';
import { toScanTelemetryConsentView, type ScanTelemetryConsentView } from './scan-telemetry-consent-view.js';

export type GrantScanTelemetryConsentDeps = {
  consent: OptionalConsentRepository;
  clock: () => Date;
  optInScanTelemetry: () => Promise<void>;
};

export async function grantScanTelemetryConsent(
  deps: GrantScanTelemetryConsentDeps,
): Promise<Result<ScanTelemetryConsentView>> {
  const record = createGrantedOptionalConsent(SCAN_TELEMETRY_PURPOSE_KEY, deps.clock());

  try {
    await deps.consent.save(record);
    await deps.optInScanTelemetry();
  } catch {
    return technicalUnexpected();
  }

  return { ok: true, value: toScanTelemetryConsentView(record) };
}
