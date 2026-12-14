import type { OptionalConsentRecord } from '../../domain/consent/optional-consent-record.js';
import type { OptionalConsentRepository } from '../../domain/consent/optional-consent-repository.js';
import type { SqliteExecutor } from '../../platform/sqlite/sqlite-executor.js';

type OptionalConsentRow = {
  purpose_key: string;
  granted_at: string;
  withdrawn_at: string | null;
};

async function persistIfNeeded(executor: SqliteExecutor): Promise<void> {
  if (executor.persist) {
    await executor.persist();
  }
}

function mapRow(row: OptionalConsentRow): OptionalConsentRecord {
  return {
    purposeKey: row.purpose_key,
    grantedAt: row.granted_at,
    withdrawnAt: row.withdrawn_at,
  };
}

export function createSqliteOptionalConsentRepository(executor: SqliteExecutor): OptionalConsentRepository {
  return {
    async save(record) {
      await executor.execute(
        `INSERT INTO optional_consent (purpose_key, granted_at, withdrawn_at)
         VALUES (?, ?, ?)
         ON CONFLICT(purpose_key) DO UPDATE SET
           granted_at = excluded.granted_at,
           withdrawn_at = excluded.withdrawn_at;`,
        [record.purposeKey, record.grantedAt, record.withdrawnAt],
      );
      await persistIfNeeded(executor);
    },
    async findByPurpose(purposeKey) {
      const rows = await executor.query<OptionalConsentRow>(
        'SELECT purpose_key, granted_at, withdrawn_at FROM optional_consent WHERE purpose_key = ?;',
        [purposeKey],
      );
      if (rows.length === 0) {
        return null;
      }
      return mapRow(rows[0]);
    },
  };
}
