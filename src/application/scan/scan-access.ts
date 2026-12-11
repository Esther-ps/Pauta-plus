import type { ConsentRepository } from '../../domain/consent/consent-repository.js';
import { consentRequired } from '../../domain/errors/catalog.js';
import { hasCurrentPrivacyConsent } from '../consent/privacy-purpose.js';
import { technicalUnexpected, type Result } from '../result.js';

export type ScanConsentDeps = {
  consent: ConsentRepository;
};

export async function withMedicineBoxConsent<T>(
  deps: ScanConsentDeps,
  operation: () => Promise<Result<T>>,
): Promise<Result<T>> {
  try {
    const consent = await deps.consent.findCurrent();
    if (!hasCurrentPrivacyConsent(consent)) {
      return { ok: false, ...consentRequired() };
    }
    return await operation();
  } catch {
    return technicalUnexpected();
  }
}