import { describe, expect, it } from 'vitest';
import { parseGs1ElementString } from './parse-gs1-element-string.js';

describe('parseGs1ElementString', () => {
  it('parses parenthesized application identifiers', () => {
    const parsed = parseGs1ElementString('(01)01234567890123(17)251231(10)LOT1');
    expect(parsed.byAi['01']).toBe('01234567890123');
    expect(parsed.byAi['17']).toBe('251231');
    expect(parsed.byAi['10']).toBe('LOT1');
  });

  it('parses FNC1-separated concatenated payload', () => {
    const gtin14 = '01234567890123';
    const parsed = parseGs1ElementString(`01${gtin14}\x1d17123131\x1d10LOTA`);
    expect(parsed.byAi['01']).toBe(gtin14);
    expect(parsed.byAi['17']).toBe('123131');
    expect(parsed.byAi['10']).toBe('LOTA');
  });
});