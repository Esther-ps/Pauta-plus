export type ConsentRecord = {
  grantedAt: string;
  purposeVersion: string;
  withdrawnAt: string | null;
};

export function isConsentGranted(record: ConsentRecord | null): boolean {
  return record !== null && record.withdrawnAt === null;
}

export function createGrantedConsent(
  purposeVersion: string,
  grantedAt: Date,
): ConsentRecord {
  return {
    grantedAt: grantedAt.toISOString(),
    purposeVersion,
    withdrawnAt: null,
  };
}

export function withdrawConsentRecord(
  record: ConsentRecord,
  withdrawnAt: Date,
): ConsentRecord {
  return {
    ...record,
    withdrawnAt: withdrawnAt.toISOString(),
  };
}