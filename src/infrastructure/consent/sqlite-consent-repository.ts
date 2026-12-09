import type { ConsentRecord } from '../../domain/consent/consent-record.js';
import type { ConsentRepository } from '../../domain/consent/consent-repository.js';
import type { SqliteExecutor } from '../../platform/sqlite/sqlite-executor.js';

type ConsentRow = {
  granted_at: string;
  purpose_version: string;
  withdrawn_at: string | null;
};

async function persistIfNeeded(executor: SqliteExecutor): Promise<void> {
  if (executor.persist) {
    await executor.persist();
  }
}

function mapRow(row: ConsentRow): ConsentRecord {
  return {
    grantedAt: row.granted_at,
    purposeVersion: row.purpose_version,
    withdrawnAt: row.withdrawn_at,
  };
}

export function createSqliteConsentRepository(executor: SqliteExecutor): ConsentRepository {
  return {
    async save(record) {
      await executor.execute(
        `INSERT INTO consent_state (single_key, granted_at, purpose_version, withdrawn_at)
         VALUES (1, ?, ?, ?)
         ON CONFLICT(single_key) DO UPDATE SET
           granted_at = excluded.granted_at,
           purpose_version = excluded.purpose_version,
           withdrawn_at = excluded.withdrawn_at;`,
        [record.grantedAt, record.purposeVersion, record.withdrawnAt],
      );
      await persistIfNeeded(executor);
    },
    async findCurrent() {
      const rows = await executor.query<ConsentRow>(
        'SELECT granted_at, purpose_version, withdrawn_at FROM consent_state WHERE single_key = 1;',
      );
      if (rows.length === 0) {
        return null;
      }
      return mapRow(rows[0]);
    },
  };
}