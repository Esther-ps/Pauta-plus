import type { SqliteExecutor } from '../../platform/sqlite/sqlite-executor.js';

export async function migrateUserSchema(executor: SqliteExecutor): Promise<void> {
  await executor.execute(`
    CREATE TABLE IF NOT EXISTS products (
      id TEXT PRIMARY KEY NOT NULL,
      name TEXT NOT NULL,
      product_type TEXT NOT NULL,
      presentation TEXT NOT NULL,
      concentration TEXT,
      notes TEXT,
      active INTEGER NOT NULL
    );
  `);
  await executor.execute(`
    CREATE TABLE IF NOT EXISTS consent_state (
      single_key INTEGER PRIMARY KEY CHECK (single_key = 1),
      granted_at TEXT NOT NULL,
      purpose_version TEXT NOT NULL,
      withdrawn_at TEXT
    );
  `);
}