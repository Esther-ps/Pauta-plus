import initSqlJs, { type Database } from 'sql.js';
import type { SqliteBindValue, SqliteExecutor } from './sqlite-executor.js';

async function loadSqlJs() {
  const browserLocation = (globalThis as typeof globalThis & { location?: { href: string } }).location;
  return initSqlJs({
    locateFile: (file) =>
      browserLocation
        ? new URL(`/assets/${file}`, browserLocation.href).toString()
        : new URL(`../../../node_modules/sql.js/dist/${file}`, import.meta.url).toString(),
  });
}

export type SqlJsExecutorHandle = {
  executor: SqliteExecutor;
  exportDatabase(): Uint8Array;
  close(): void;
};

export async function createSqlJsExecutor(
  seed?: Uint8Array,
): Promise<SqlJsExecutorHandle> {
  const SQL = await loadSqlJs();
  const database: Database = seed ? new SQL.Database(seed) : new SQL.Database();

  const executor: SqliteExecutor = {
    async execute(sql, params = []) {
      database.run(sql, params as SqliteBindValue[]);
    },
    async query<T extends Record<string, unknown>>(sql: string, params: SqliteBindValue[] = []) {
      const statement = database.prepare(sql);
      statement.bind(params);
      const rows: T[] = [];
      while (statement.step()) {
        rows.push(statement.getAsObject() as T);
      }
      statement.free();
      return rows;
    },
  };

  return {
    executor,
    exportDatabase() {
      return database.export();
    },
    close() {
      database.close();
    },
  };
}
