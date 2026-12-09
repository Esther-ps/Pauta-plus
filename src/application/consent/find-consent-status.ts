import type { ConsentRepository } from '../../domain/consent/consent-repository.js';
import { technicalUnexpected, type Result } from '../result.js';
import { toConsentStatusView, type ConsentStatusView } from './consent-view.js';

export type FindConsentStatusDeps = {
  consent: ConsentRepository;
};

export async function findConsentStatus(
  deps: FindConsentStatusDeps,
): Promise<Result<ConsentStatusView>> {
  try {
    const current = await deps.consent.findCurrent();
    return { ok: true, value: toConsentStatusView(current) };
  } catch {
    return technicalUnexpected();
  }
}