import { expect, it, vi } from 'vitest';
import { openCapacitorSqlite } from './capacitor-sqlite-database.js';

const { run, beginTransaction, commitTransaction, rollbackTransaction } = vi.hoisted(() => ({
  run: vi.fn().mockResolvedValue({ changes: 1 }),
  beginTransaction: vi.fn(),
  commitTransaction: vi.fn(),
  rollbackTransaction: vi.fn(),
}));

vi.mock('@capacitor-community/sqlite', () => ({
  CapacitorSQLite: {},
  SQLiteConnection: class {
    async checkConnectionsConsistency() {
      return { result: true };
    }

    async isConnection() {
      return { result: false };
    }

    async createConnection() {
      return { open: vi.fn(), close: vi.fn(), run, beginTransaction, commitTransaction, rollbackTransaction };
    }

    async saveToStore() {
      throw new Error('saveToStore is unavailable on Android');
    }
  },
}));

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
