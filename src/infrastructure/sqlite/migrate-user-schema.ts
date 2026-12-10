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
  await executor.execute(`
    CREATE TABLE IF NOT EXISTS schedules (
      id TEXT PRIMARY KEY NOT NULL,
      product_id TEXT NOT NULL,
      dose_amount TEXT NOT NULL,
      dose_unit TEXT NOT NULL,
      times_json TEXT NOT NULL,
      frequency TEXT NOT NULL,
      weekdays_json TEXT NOT NULL,
      start_date TEXT NOT NULL,
      end_date TEXT,
      status TEXT NOT NULL
    );
  `);
  await executor.execute(`
    CREATE INDEX IF NOT EXISTS schedules_product_id ON schedules (product_id);
  `);
  await executor.execute(`
    CREATE TRIGGER IF NOT EXISTS schedules_validate_product_on_insert
    AFTER INSERT ON schedules
    WHEN NOT EXISTS (SELECT 1 FROM products WHERE id = NEW.product_id AND active = 1)
    BEGIN
      SELECT RAISE(ABORT, 'schedule requires an active product');
    END;
  `);
  await executor.execute(`
    CREATE TRIGGER IF NOT EXISTS schedules_validate_product_on_update
    AFTER UPDATE OF product_id ON schedules
    WHEN NEW.product_id <> OLD.product_id
      AND NOT EXISTS (SELECT 1 FROM products WHERE id = NEW.product_id AND active = 1)
    BEGIN
      SELECT RAISE(ABORT, 'schedule requires an active product');
    END;
  `);
  await executor.execute(`
    CREATE TRIGGER IF NOT EXISTS products_delete_schedules
    AFTER DELETE ON products
    BEGIN
      DELETE FROM schedules WHERE product_id = OLD.id;
    END;
  `);
}
