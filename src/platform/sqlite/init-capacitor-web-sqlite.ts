import { Capacitor } from '@capacitor/core';
import { CapacitorSQLite } from '@capacitor-community/sqlite';
import { defineCustomElements } from 'jeep-sqlite/loader';

export async function initCapacitorWebSqlite(): Promise<void> {
  if (Capacitor.getPlatform() !== 'web') {
    return;
  }

  defineCustomElements(window);
  await customElements.whenDefined('jeep-sqlite');
  await CapacitorSQLite.initWebStore();
}