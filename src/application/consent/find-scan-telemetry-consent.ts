import type { OptionalConsentRepository } from '../../domain/consent/optional-consent-repository.js';
import { SCAN_TELEMETRY_PURPOSE_KEY } from '../../domain/consent/scan-telemetry-purpose.js';
import { technicalUnexpected, type Result } from '../result.js';
import { toScanTelemetryConsentView, type ScanTelemetryConsentView } from './scan-telemetry-consent-view.js';

export type FindScanTelemetryConsentDeps = {
  consent: OptionalConsentRepository;
};

export async function findScanTelemetryConsent(
  deps: FindScanTelemetryConsentDeps,
): Promise<Result<ScanTelemetryConsentView>> {
  try {
    const current = await deps.consent.findByPurpose(SCAN_TELEMETRY_PURPOSE_KEY);
    return { ok: true, value: toScanTelemetryConsentView(current) };
  } catch {
    return technicalUnexpected();
  }
}
