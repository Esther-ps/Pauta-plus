import { createSqlJsExecutor } from './sqljs-sqlite-executor.js';
import type { SqliteBindValue, SqliteExecutor } from './sqlite-executor.js';

const STORAGE_NAME = 'pauta-local';
const STORAGE_VERSION = 1;
const DATABASES_STORE = 'databases';
const DATABASE_KEY = 'pauta';

function openStorage(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(STORAGE_NAME, STORAGE_VERSION);
    request.onupgradeneeded = () => {
      request.result.createObjectStore(DATABASES_STORE);
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('No se pudo abrir IndexedDB'));
    request.onblocked = () => reject(new Error('IndexedDB está bloqueado por otra pestaña'));
  });
}

async function loadDatabase(storage: IDBDatabase): Promise<Uint8Array | undefined> {
  return new Promise((resolve, reject) => {
    const request = storage.transaction(DATABASES_STORE, 'readonly')
      .objectStore(DATABASES_STORE)
      .get(DATABASE_KEY);
    request.onsuccess = () => {
      const value = request.result as ArrayBuffer | Uint8Array | undefined;
      resolve(value ? new Uint8Array(value) : undefined);
    };
    request.onerror = () => reject(request.error ?? new Error('No se pudo leer IndexedDB'));
  });
}

async function saveDatabase(storage: IDBDatabase, data: Uint8Array): Promise<void> {
  await new Promise<void>((resolve, reject) => {
    const transaction = storage.transaction(DATABASES_STORE, 'readwrite');
    transaction.objectStore(DATABASES_STORE).put(data.slice().buffer, DATABASE_KEY);
    transaction.oncomplete = () => resolve();
    transaction.onerror = () => reject(transaction.error ?? new Error('No se pudo guardar en IndexedDB'));
    transaction.onabort = () => reject(transaction.error ?? new Error('Se canceló el guardado en IndexedDB'));
  });
}

export async function openIndexedDbSqlite(): Promise<{
  executor: SqliteExecutor;
  close(): Promise<void>;
}> {
  const storage = await openStorage();
  try {
    const handle = await createSqlJsExecutor(await loadDatabase(storage));
    const executor: SqliteExecutor = {
      async execute(sql: string, values: SqliteBindValue[] = []) {
        await handle.executor.execute(sql, values);
      },
      async query<T extends Record<string, unknown>>(
        sql: string,
        values: SqliteBindValue[] = [],
      ) {
        return handle.executor.query<T>(sql, values);
      },
      async persist() {
        await saveDatabase(storage, handle.exportDatabase());
      },
    };
    return {
      executor,
      async close() {
        handle.close();
        storage.close();
      },
    };
  } catch (error) {
    storage.close();
    throw error;
  }
}
