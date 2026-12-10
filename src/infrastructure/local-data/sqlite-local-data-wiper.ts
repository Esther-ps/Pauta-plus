import type { LocalDataWiper } from '../../domain/local-data/local-data-wiper.js';
import type { SqliteExecutor } from '../../platform/sqlite/sqlite-executor.js';

async function persistIfNeeded(executor: SqliteExecutor): Promise<void> {
  if (executor.persist) {
    await executor.persist();
  }
}

export function createSqliteLocalDataWiper(executor: SqliteExecutor): LocalDataWiper {
  return {
    async wipeAll() {
      // The product deletion trigger removes its schedules in the same statement.
      await executor.execute('DELETE FROM products;');
      await executor.execute('DELETE FROM consent_state;');
      await persistIfNeeded(executor);
    },
  };
}
