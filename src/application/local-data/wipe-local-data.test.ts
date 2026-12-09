import { describe, expect, it } from 'vitest';
import { createFakeWiper } from '../products/test-fakes.js';
import { wipeLocalData } from './wipe-local-data.js';

describe('wipeLocalData', () => {
  it('invoca el wiper', async () => {
    const wiper = createFakeWiper();

    const result = await wipeLocalData({ wiper });

    expect(result).toEqual({ ok: true, value: null });
    expect(wiper.wiped).toBe(true);
  });
});