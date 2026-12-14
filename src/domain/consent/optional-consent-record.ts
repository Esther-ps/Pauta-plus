export type OptionalConsentRecord = {
  purposeKey: string;
  grantedAt: string;
  withdrawnAt: string | null;
};

export function isOptionalConsentActive(
  record: OptionalConsentRecord | null,
  purposeKey: string,
): record is OptionalConsentRecord {
  return record !== null && record.purposeKey === purposeKey && record.withdrawnAt === null;
}

export function createGrantedOptionalConsent(purposeKey: string, grantedAt: Date): OptionalConsentRecord {
  return {
    purposeKey,
    grantedAt: grantedAt.toISOString(),
    withdrawnAt: null,
  };
}

export function withdrawOptionalConsentRecord(
  record: OptionalConsentRecord,
  withdrawnAt: Date,
): OptionalConsentRecord {
  return {
    ...record,
    withdrawnAt: withdrawnAt.toISOString(),
  };
}
