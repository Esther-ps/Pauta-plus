import type { ConsentRecord } from '../../domain/consent/consent-record.js';

export const PRIVACY_PURPOSE_VERSION = 'privacy-v2';

export function hasCurrentPrivacyConsent(record: ConsentRecord | null): record is ConsentRecord {
  return record?.purposeVersion === PRIVACY_PURPOSE_VERSION && record.withdrawnAt === null;
}
