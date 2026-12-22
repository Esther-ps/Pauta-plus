import { describe, expect, it } from 'vitest';
import { parseMedicineBoxBarcodes } from './parse-medicine-box-barcodes.js';
import { isValidEan13CheckDigit } from './validate-ean-13-check-digit.js';

function ean13ForSpanishCn(cn: string): string {
  const prefix = `847000${cn}`;
  expect(prefix).toHaveLength(12);
  let sum = 0;
  for (let index = 0; index < 12; index += 1) {
    const digit = Number(prefix[index]);
    sum += index % 2 === 0 ? digit : digit * 3;
  }
  const check = (10 - (sum % 10)) % 10;
  const ean = `${prefix}${check}`;
  expect(isValidEan13CheckDigit(ean)).toBe(true);
  return ean;
}

describe('parseMedicineBoxBarcodes', () => {
  it('derives national code from valid Spanish pharma EAN-13', () => {
    const ean = ean13ForSpanishCn('728979');
    const parsed = parseMedicineBoxBarcodes([
      { format: 'ean_13', rawValue: ean },
    ]);
    expect(parsed.nationalCodeCandidates).toEqual(['728979']);
    expect(parsed.ambiguousNationalCodes).toBe(false);
  });

  it('ignores EAN-13 with invalid checksum', () => {
    const parsed = parseMedicineBoxBarcodes([
      { format: 'ean_13', rawValue: '8470000728970' },
    ]);
    expect(parsed.nationalCodeCandidates).toEqual([]);
  });

  it('extracts GTIN from Data Matrix GS1 without exposing lot or serial', () => {
    const ean = ean13ForSpanishCn('612345');
    const gtin14 = `0${ean}`;
    const raw = `(01)${gtin14}(17)251231(10)LOT1(21)SER9`;
    const parsed = parseMedicineBoxBarcodes([
      { format: 'data_matrix', rawValue: raw },
    ]);
    expect(parsed.nationalCodeCandidates).toEqual(['612345']);
    expect(parsed.ignoredRestrictedGs1Elements).toBe(true);
  });

  it('flags ambiguous national codes from multiple barcodes', () => {
    const eanA = ean13ForSpanishCn('111111');
    const eanB = ean13ForSpanishCn('222222');
    const parsed = parseMedicineBoxBarcodes([
      { format: 'ean_13', rawValue: eanA },
      { format: 'ean_13', rawValue: eanB },
    ]);
    expect(parsed.ambiguousNationalCodes).toBe(true);
    expect(parsed.nationalCodeCandidates).toHaveLength(2);
  });
});