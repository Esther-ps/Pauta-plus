import { describe, expect, it } from 'vitest';
import { normalizeGs1BarcodeRawValue } from './normalize-gs1-barcode-raw-value.js';
import { parseGs1ElementString } from './parse-gs1-element-string.js';
import { spanishNationalCodeCheckDigit } from './spanish-pharma-national-code.js';

describe('normalizeGs1BarcodeRawValue', () => {
  it('strips symbology prefix from ML Kit payloads', () => {
    const six = '728979';
    const seven = `${six}${spanishNationalCodeCheckDigit(six)}`;
    const gtin14 = `0847000${seven}`;
    const raw = `]d201${gtin14}`;
    const normalized = normalizeGs1BarcodeRawValue(raw);
    const parsed = parseGs1ElementString(normalized);
    expect(parsed.byAi['01']).toBe(gtin14);
  });

  it('removes leading FNC1 separators', () => {
    const raw = `\x1d0108470001234567890123`;
    const normalized = normalizeGs1BarcodeRawValue(raw);
    expect(normalized.startsWith('01')).toBe(true);
  });
});