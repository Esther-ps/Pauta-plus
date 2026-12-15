import { createGrantedOptionalConsent } from '../../domain/consent/optional-consent-record.js';
import type { OptionalConsentRepository } from '../../domain/consent/optional-consent-repository.js';
import { SCAN_EVALUATION_IMAGE_PURPOSE_KEY } from '../../domain/consent/scan-evaluation-image-purpose.js';
import { technicalUnexpected, type Result } from '../result.js';
import {
  toScanEvaluationImageConsentView,
  type ScanEvaluationImageConsentView,
} from './scan-evaluation-image-consent-view.js';

export type GrantScanEvaluationImageConsentDeps = {
  consent: OptionalConsentRepository;
  clock: () => Date;
  optInScanEvaluationImage: () => Promise<void>;
};

export async function grantScanEvaluationImageConsent(
  deps: GrantScanEvaluationImageConsentDeps,
): Promise<Result<ScanEvaluationImageConsentView>> {
  const record = createGrantedOptionalConsent(SCAN_EVALUATION_IMAGE_PURPOSE_KEY, deps.clock());

  try {
    await deps.consent.save(record);
    await deps.optInScanEvaluationImage();
  } catch {
    return technicalUnexpected();
  }

  return { ok: true, value: toScanEvaluationImageConsentView(record) };
}