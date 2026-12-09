import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import initSqlJs, { type Database } from 'sql.js';
import type { SqliteBindValue, SqliteExecutor } from './sqlite-executor.js';

const moduleDir = dirname(fileURLToPath(import.meta.url));

async function loadSqlJs() {
  const wasmPath = join(moduleDir, '../../../node_modules/sql.js/dist/sql-wasm.wasm');
  return initSqlJs({
    locateFile: (file) => join(dirname(wasmPath), file),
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