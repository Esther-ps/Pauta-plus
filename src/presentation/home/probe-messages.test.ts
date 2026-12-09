import { describe, expect, it } from 'vitest';
import { PROBE_ERROR_MESSAGES, PROBE_UI_CODES } from './probe-messages.js';

describe('probe-messages', () => {
  it('define un mensaje no vacío por cada código de interfaz', () => {
    for (const code of PROBE_UI_CODES) {
      expect(PROBE_ERROR_MESSAGES[code].trim().length).toBeGreaterThan(0);
    }
  });
});