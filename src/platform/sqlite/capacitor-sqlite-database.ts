import { CapacitorSQLite, SQLiteConnection } from '@capacitor-community/sqlite';
import type { SqliteBindValue, SqliteExecutor } from './sqlite-executor.js';

export const PAUTA_DB_NAME = 'pauta';

export type CapacitorSqliteHandle = {
  executor: SqliteExecutor;
  close(): Promise<void>;
};

export async function openCapacitorSqlite(): Promise<CapacitorSqliteHandle> {
  const sqlite = new SQLiteConnection(CapacitorSQLite);
  let connection;
  try {
    connection = await sqlite.createConnection(
      PAUTA_DB_NAME,
      false,
      'no-encryption',
      1,
      false,
    );
  } catch {
    connection = await sqlite.retrieveConnection(PAUTA_DB_NAME, false);
  }
  await connection.open();

  const executor: SqliteExecutor = {
    async execute(statement, values: SqliteBindValue[] = []) {
      await connection.run(statement, values);
    },
    async query<T extends Record<string, unknown>>(
      statement: string,
      values: SqliteBindValue[] = [],
    ) {
      const result = await connection.query(statement, values);
      return (result.values ?? []) as T[];
    },
    async persist() {
      await sqlite.saveToStore(PAUTA_DB_NAME);
    },
  };

  return {
    executor,
    async close() {
      await connection.close();
    },
  };
}