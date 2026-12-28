import { beforeEach, describe, expect, it, vi } from 'vitest';

const { getPlatform, defineCustomElements, initWebStore } = vi.hoisted(() => ({
  getPlatform: vi.fn(() => 'web'),
  defineCustomElements: vi.fn(),
  initWebStore: vi.fn(async () => undefined),
}));

vi.mock('@capacitor/core', () => ({
  Capacitor: { getPlatform: getPlatform },
}));

vi.mock('@capacitor-community/sqlite', () => ({
  CapacitorSQLite: { initWebStore },
}));

vi.mock('jeep-sqlite/loader', () => ({
  defineCustomElements,
}));

import { initCapacitorWebSqlite } from './init-capacitor-web-sqlite.js';

describe('initCapacitorWebSqlite', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    getPlatform.mockReturnValue('ios');
  });

  it('skips jeep-sqlite off the web', async () => {
    await initCapacitorWebSqlite();
    expect(getPlatform).toHaveBeenCalled();
    expect(defineCustomElements).not.toHaveBeenCalled();
    expect(initWebStore).not.toHaveBeenCalled();
  });
});
