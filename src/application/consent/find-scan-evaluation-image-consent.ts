import type { OptionalConsentRepository } from '../../domain/consent/optional-consent-repository.js';
import { SCAN_EVALUATION_IMAGE_PURPOSE_KEY } from '../../domain/consent/scan-evaluation-image-purpose.js';
import { technicalUnexpected, type Result } from '../result.js';
import {
  toScanEvaluationImageConsentView,
  type ScanEvaluationImageConsentView,
} from './scan-evaluation-image-consent-view.js';

export type FindScanEvaluationImageConsentDeps = {
  consent: OptionalConsentRepository;
};

export async function findScanEvaluationImageConsent(
  deps: FindScanEvaluationImageConsentDeps,
): Promise<Result<ScanEvaluationImageConsentView>> {
  try {
    const record = await deps.consent.findByPurpose(SCAN_EVALUATION_IMAGE_PURPOSE_KEY);
    return { ok: true, value: toScanEvaluationImageConsentView(record) };
  } catch {
    return technicalUnexpected();
  }
}