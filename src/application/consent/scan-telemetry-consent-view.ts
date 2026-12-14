import {
  isOptionalConsentActive,
  type OptionalConsentRecord,
} from '../../domain/consent/optional-consent-record.js';
import { SCAN_TELEMETRY_PURPOSE_KEY } from '../../domain/consent/scan-telemetry-purpose.js';

export type ScanTelemetryConsentView = {
  granted: boolean;
  grantedAt: string | null;
  purposeKey: string | null;
  withdrawnAt: string | null;
};

export function toScanTelemetryConsentView(record: OptionalConsentRecord | null): ScanTelemetryConsentView {
  if (record === null || record.purposeKey !== SCAN_TELEMETRY_PURPOSE_KEY) {
    return {
      granted: false,
      grantedAt: null,
      purposeKey: null,
      withdrawnAt: null,
    };
  }

  return {
    granted: isOptionalConsentActive(record, SCAN_TELEMETRY_PURPOSE_KEY),
    grantedAt: record.grantedAt,
    purposeKey: record.purposeKey,
    withdrawnAt: record.withdrawnAt,
  };
}
