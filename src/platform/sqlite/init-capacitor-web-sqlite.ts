import { Capacitor } from '@capacitor/core';
import { CapacitorSQLite } from '@capacitor-community/sqlite';
import { defineCustomElements } from 'jeep-sqlite/loader';

type JeepSqliteElement = HTMLElement & {
  isStoreOpen(): Promise<boolean>;
};

const STORE_WAIT_MS = 20_000;

async function waitForJeepSqliteStore(): Promise<void> {
  const jeep = document.querySelector('jeep-sqlite') as JeepSqliteElement | null;
  if (!jeep?.isStoreOpen) {
    throw new Error('jeep-sqlite element is missing from the page');
  }

  const deadline = Date.now() + STORE_WAIT_MS;
  while (Date.now() < deadline) {
    if (await jeep.isStoreOpen()) {
      return;
    }
    await new Promise((resolve) => setTimeout(resolve, 100));
  }

  throw new Error('jeep-sqlite store did not open in time');
}

export async function initCapacitorWebSqlite(): Promise<void> {
  if (Capacitor.getPlatform() !== 'web') {
    return;
  }

  defineCustomElements(window);
  await customElements.whenDefined('jeep-sqlite');
  await waitForJeepSqliteStore();
  await CapacitorSQLite.initWebStore();
}