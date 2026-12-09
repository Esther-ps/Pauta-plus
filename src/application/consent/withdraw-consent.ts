import { withdrawConsentRecord } from '../../domain/consent/consent-record.js';
import type { ConsentRepository } from '../../domain/consent/consent-repository.js';
import { technicalUnexpected, type Result } from '../result.js';
import { toConsentStatusView, type ConsentStatusView } from './consent-view.js';

export type WithdrawConsentDeps = {
  consent: ConsentRepository;
  clock: () => Date;
};

export async function withdrawConsent(
  deps: WithdrawConsentDeps,
): Promise<Result<ConsentStatusView>> {
  let current;
  try {
    current = await deps.consent.findCurrent();
  } catch {
    return technicalUnexpected();
  }

  if (current === null || current.withdrawnAt !== null) {
    return { ok: true, value: toConsentStatusView(current) };
  }

  const withdrawn = withdrawConsentRecord(current, deps.clock());

  try {
    await deps.consent.save(withdrawn);
  } catch {
    return technicalUnexpected();
  }

  return { ok: true, value: toConsentStatusView(withdrawn) };
}