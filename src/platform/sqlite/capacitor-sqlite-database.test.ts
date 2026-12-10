import { expect, it, vi } from 'vitest';
import { openCapacitorSqlite } from './capacitor-sqlite-database.js';

const { run } = vi.hoisted(() => ({ run: vi.fn().mockResolvedValue({ changes: 1 }) }));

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
      return { open: vi.fn(), close: vi.fn(), run };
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
