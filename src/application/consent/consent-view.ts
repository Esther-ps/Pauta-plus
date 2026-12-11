import type { ConsentRecord } from '../../domain/consent/consent-record.js';
import { hasCurrentPrivacyConsent } from './privacy-purpose.js';

export type ConsentStatusView = {
  granted: boolean;
  grantedAt: string | null;
  purposeVersion: string | null;
  withdrawnAt: string | null;
};

export function toConsentStatusView(record: ConsentRecord | null): ConsentStatusView {
  if (record === null) {
    return {
      granted: false,
      grantedAt: null,
      purposeVersion: null,
      withdrawnAt: null,
    };
  }

  return {
    granted: hasCurrentPrivacyConsent(record),
    grantedAt: record.grantedAt,
    purposeVersion: record.purposeVersion,
    withdrawnAt: record.withdrawnAt,
  };
}
