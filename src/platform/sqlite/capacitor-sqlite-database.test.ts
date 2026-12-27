import { beforeEach, expect, it, vi } from 'vitest';
import { PAUTA_DB_NAME, openCapacitorSqlite } from './capacitor-sqlite-database.js';

const { run, beginTransaction, commitTransaction, rollbackTransaction, createConnection } = vi.hoisted(() => {
  const run = vi.fn().mockResolvedValue({ changes: 1 });
  const beginTransaction = vi.fn();
  const commitTransaction = vi.fn();
  const rollbackTransaction = vi.fn();
  const createConnection = vi.fn(async (
    _database: string,
    _encrypted: boolean,
    _mode: string,
    _version: number,
    _readonly: boolean,
  ) => ({
    open: vi.fn(),
    close: vi.fn(),
    run,
    beginTransaction,
    commitTransaction,
    rollbackTransaction,
  }));
  return { run, beginTransaction, commitTransaction, rollbackTransaction, createConnection };
});

vi.mock('@capacitor-community/sqlite', () => ({
  CapacitorSQLite: {},
  SQLiteConnection: class {
    async checkConnectionsConsistency() {
      return { result: true };
    }

    async isConnection() {
      return { result: false };
    }

    async createConnection(
      database: string,
      encrypted: boolean,
      mode: string,
      version: number,
      readonly: boolean,
    ) {
      return createConnection(database, encrypted, mode, version, readonly);
    }

    async saveToStore() {
      throw new Error('saveToStore is unavailable on Android');
    }
  },
}));

beforeEach(() => {
  run.mockClear();
  beginTransaction.mockClear();
  commitTransaction.mockClear();
  rollbackTransaction.mockClear();
  createConnection.mockClear();
});

it('abre la base pauta sin cifrado', async () => {
  const { close } = await openCapacitorSqlite();
  try {
    expect(PAUTA_DB_NAME).toBe('pauta');
    expect(createConnection).toHaveBeenCalledExactlyOnceWith('pauta', false, 'no-encryption', 1, false);
  } finally {
    await close();
  }
});

it('completa una escritura nativa sin guardar una copia en el almacén web', async () => {
  const { close, executor } = await openCapacitorSqlite();
  try {
    const insert = 'INSERT INTO test_table (id) VALUES (?)';
    await executor.execute(insert, ['test']);
    await executor.persist?.();
    expect(run).toHaveBeenCalledExactlyOnceWith(insert, ['test']);
  } finally {
    await close();
  }
});

it('usa la transacción nativa y vuelve al modo normal al confirmar o deshacer', async () => {
  const { close, executor } = await openCapacitorSqlite();
  const insert = 'INSERT INTO test_table (id) VALUES (?)';
  try {
    await executor.transaction!.begin();
    await executor.execute(insert, ['confirmed']);
    await executor.transaction!.commit();
    expect(beginTransaction).toHaveBeenCalledTimes(1);
    expect(commitTransaction).toHaveBeenCalledTimes(1);
    expect(run).toHaveBeenLastCalledWith(insert, ['confirmed'], false);

    await executor.transaction!.begin();
    run.mockRejectedValueOnce(new Error('fallo ficticio'));
    await expect(executor.execute(insert, ['rolled back'])).rejects.toThrow('fallo ficticio');
    await executor.transaction!.rollback();
    expect(rollbackTransaction).toHaveBeenCalledTimes(1);
    await executor.execute(insert, ['normal']);
    expect(run).toHaveBeenLastCalledWith(insert, ['normal']);
  } finally { await close(); }
});
