import { withdrawOptionalConsentRecord } from '../../domain/consent/optional-consent-record.js';
import type { OptionalConsentRepository } from '../../domain/consent/optional-consent-repository.js';
import { SCAN_TELEMETRY_PURPOSE_KEY } from '../../domain/consent/scan-telemetry-purpose.js';
import { technicalUnexpected, type Result } from '../result.js';
import { toScanTelemetryConsentView, type ScanTelemetryConsentView } from './scan-telemetry-consent-view.js';

export type WithdrawScanTelemetryConsentDeps = {
  consent: OptionalConsentRepository;
  clock: () => Date;
  optOutScanTelemetry: () => Promise<void>;
};

export async function withdrawScanTelemetryConsent(
  deps: WithdrawScanTelemetryConsentDeps,
): Promise<Result<ScanTelemetryConsentView>> {
  let current;
  try {
    current = await deps.consent.findByPurpose(SCAN_TELEMETRY_PURPOSE_KEY);
  } catch {
    return technicalUnexpected();
  }

  if (current !== null && current.withdrawnAt === null) {
    const withdrawn = withdrawOptionalConsentRecord(current, deps.clock());
    try {
      await deps.consent.save(withdrawn);
    } catch {
      return technicalUnexpected();
    }
    current = withdrawn;
  }

  try {
    await deps.optOutScanTelemetry();
  } catch {
    return technicalUnexpected();
  }

  return { ok: true, value: toScanTelemetryConsentView(current) };
}
