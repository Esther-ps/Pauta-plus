import { describe, expect, it } from 'vitest';
import { parseMedicineBoxBarcodes } from './parse-medicine-box-barcodes.js';
import { spanishNationalCodeCheckDigit } from './spanish-pharma-national-code.js';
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

  it('ignores commercial Spanish EAN-13 without NTIN pharma prefix', () => {
    const body = '843700123456';
    let sum = 0;
    for (let index = 0; index < 12; index += 1) {
      const digit = Number(body[index]);
      sum += index % 2 === 0 ? digit : digit * 3;
    }
    const check = (10 - (sum % 10)) % 10;
    const ean = `${body}${check}`;
    const parsed = parseMedicineBoxBarcodes([{ format: 'ean_13', rawValue: ean }]);
    expect(parsed.nationalCodeCandidates).toEqual([]);
  });

  it('extracts CN from NTIN GTIN-14 in Data Matrix without treating lot as GTIN', () => {
    const six = '612345';
    const seven = `${six}${spanishNationalCodeCheckDigit(six)}`;
    const gtin14 = `0847000${seven}`;
    const raw = `(01)${gtin14}(17)251231(10)LOT1(21)SER9`;
    const parsed = parseMedicineBoxBarcodes([
      { format: 'data_matrix', rawValue: raw },
    ]);
    expect(parsed.nationalCodeCandidates).toEqual(['612345']);
    expect(parsed.ignoredRestrictedGs1Elements).toBe(true);
  });

  it('prefers AI 712 for Spanish national code in Data Matrix', () => {
    const six = '612345';
    const seven = `${six}${spanishNationalCodeCheckDigit(six)}`;
    const raw = `(01)084123456789012(712)${seven}`;
    const parsed = parseMedicineBoxBarcodes([
      { format: 'data_matrix', rawValue: raw },
    ]);
    expect(parsed.nationalCodeCandidates).toEqual(['612345']);
  });

  it('extracts CN from symbology-prefixed ML Kit Data Matrix payload', () => {
    const six = '728979';
    const seven = `${six}${spanishNationalCodeCheckDigit(six)}`;
    const gtin14 = `0847000${seven}`;
    const raw = `]d201${gtin14}`;
    const parsed = parseMedicineBoxBarcodes([
      { format: 'data_matrix', rawValue: raw },
    ]);
    expect(parsed.nationalCodeCandidates).toEqual(['728979']);
  });

  it('parses GS1 with FNC1 separators from scanner payloads', () => {
    const six = '728979';
    const seven = `${six}${spanishNationalCodeCheckDigit(six)}`;
    const gtin14 = `0847000${seven}`;
    const raw = `01${gtin14}\x1d17251231\x1d10LOTX`;
    const parsed = parseMedicineBoxBarcodes([
      { format: 'data_matrix', rawValue: raw },
    ]);
    expect(parsed.nationalCodeCandidates).toEqual(['728979']);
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