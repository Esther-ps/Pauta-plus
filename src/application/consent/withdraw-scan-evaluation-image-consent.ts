import { withdrawOptionalConsentRecord } from '../../domain/consent/optional-consent-record.js';
import type { OptionalConsentRepository } from '../../domain/consent/optional-consent-repository.js';
import { SCAN_EVALUATION_IMAGE_PURPOSE_KEY } from '../../domain/consent/scan-evaluation-image-purpose.js';
import { technicalUnexpected, type Result } from '../result.js';
import {
  toScanEvaluationImageConsentView,
  type ScanEvaluationImageConsentView,
} from './scan-evaluation-image-consent-view.js';

export type WithdrawScanEvaluationImageConsentDeps = {
  consent: OptionalConsentRepository;
  clock: () => Date;
  optOutScanEvaluationImage: () => Promise<void>;
};

export async function withdrawScanEvaluationImageConsent(
  deps: WithdrawScanEvaluationImageConsentDeps,
): Promise<Result<ScanEvaluationImageConsentView>> {
  let current;
  try {
    current = await deps.consent.findByPurpose(SCAN_EVALUATION_IMAGE_PURPOSE_KEY);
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
    await deps.optOutScanEvaluationImage();
  } catch {
    return technicalUnexpected();
  }

  return { ok: true, value: toScanEvaluationImageConsentView(current) };
}