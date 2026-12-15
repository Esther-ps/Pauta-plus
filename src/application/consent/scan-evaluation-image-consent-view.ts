import {
  isOptionalConsentActive,
  type OptionalConsentRecord,
} from '../../domain/consent/optional-consent-record.js';
import { SCAN_EVALUATION_IMAGE_PURPOSE_KEY } from '../../domain/consent/scan-evaluation-image-purpose.js';

export type ScanEvaluationImageConsentView = {
  granted: boolean;
  grantedAt: string | null;
  purposeKey: string | null;
  withdrawnAt: string | null;
};

export function toScanEvaluationImageConsentView(
  record: OptionalConsentRecord | null,
): ScanEvaluationImageConsentView {
  if (record === null || record.purposeKey !== SCAN_EVALUATION_IMAGE_PURPOSE_KEY) {
    return {
      granted: false,
      grantedAt: null,
      purposeKey: null,
      withdrawnAt: null,
    };
  }

  return {
    granted: isOptionalConsentActive(record, SCAN_EVALUATION_IMAGE_PURPOSE_KEY),
    grantedAt: record.grantedAt,
    purposeKey: record.purposeKey,
    withdrawnAt: record.withdrawnAt,
  };
}