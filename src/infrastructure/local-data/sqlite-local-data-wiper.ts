import type { LocalDataWiper } from '../../domain/local-data/local-data-wiper.js';
import type { SqliteExecutor } from '../../platform/sqlite/sqlite-executor.js';
import { withSqliteTransaction } from '../intakes/schedule-version-storage.js';

export function createSqliteLocalDataWiper(executor: SqliteExecutor): LocalDataWiper {
  return {
    async wipeAll() {
      await withSqliteTransaction(executor, async () => {
        await executor.execute('DELETE FROM intakes;');
        await executor.execute('DELETE FROM reminder_openings;');
        await executor.execute('DELETE FROM reminder_postponements;');
        await executor.execute('DELETE FROM intake_schedule_versions;');
        // The product deletion trigger removes its schedules in the same statement.
        await executor.execute('DELETE FROM products;');
        await executor.execute('DELETE FROM consent_state;');
        await executor.execute('DELETE FROM optional_consent;');
      });
    },
  };
}
