import { createGrantedConsent } from '../../domain/consent/consent-record.js';
import type { ConsentRepository } from '../../domain/consent/consent-repository.js';
import { technicalUnexpected, type Result } from '../result.js';
import { toConsentStatusView, type ConsentStatusView } from './consent-view.js';

export type GrantConsentDeps = {
  consent: ConsentRepository;
  clock: () => Date;
};

export type GrantConsentCommand = {
  purposeVersion: string;
};

export async function grantConsent(
  deps: GrantConsentDeps,
  command: GrantConsentCommand,
): Promise<Result<ConsentStatusView>> {
  const record = createGrantedConsent(command.purposeVersion, deps.clock());

  try {
    await deps.consent.save(record);
  } catch {
    return technicalUnexpected();
  }

  return { ok: true, value: toConsentStatusView(record) };
}