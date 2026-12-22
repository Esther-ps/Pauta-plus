import { describe, expect, it } from 'vitest';
import { isValidEan13CheckDigit } from './validate-ean-13-check-digit.js';

describe('isValidEan13CheckDigit', () => {
  it('accepts a known valid EAN-13', () => {
    expect(isValidEan13CheckDigit('5901234123457')).toBe(true);
  });

  it('rejects wrong check digit', () => {
    expect(isValidEan13CheckDigit('5901234123450')).toBe(false);
  });
});