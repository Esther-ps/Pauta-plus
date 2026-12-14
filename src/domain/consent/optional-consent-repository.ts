import type { OptionalConsentRecord } from './optional-consent-record.js';

export type OptionalConsentRepository = {
  save(record: OptionalConsentRecord): Promise<void>;
  findByPurpose(purposeKey: string): Promise<OptionalConsentRecord | null>;
};
