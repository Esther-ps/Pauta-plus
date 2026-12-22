import { describe, expect, it } from 'vitest';
import {
  isValidSpanishNationalCodeSevenDigits,
  nationalCodeFromPharmaNtinEan13,
  nationalCodeFromPharmaNtinGtin14,
  nationalCodeFromSpainGs1Ai712,
  spanishNationalCodeCheckDigit,
} from './spanish-pharma-national-code.js';
import { isValidEan13CheckDigit } from './validate-ean-13-check-digit.js';

function ean13ForSpanishNtinCn(cn: string): string {
  const prefix = `847000${cn}`;
  let sum = 0;
  for (let index = 0; index < 12; index += 1) {
    const digit = Number(prefix[index]);
    sum += index % 2 === 0 ? digit : digit * 3;
  }
  const check = (10 - (sum % 10)) % 10;
  return `${prefix}${check}`;
}

function commercialSpanishEan13(): string {
  const body = '843700123456';
  let sum = 0;
  for (let index = 0; index < 12; index += 1) {
    const digit = Number(body[index]);
    sum += index % 2 === 0 ? digit : digit * 3;
  }
  const check = (10 - (sum % 10)) % 10;
  const ean = `${body}${check}`;
  expect(isValidEan13CheckDigit(ean)).toBe(true);
  expect(ean.startsWith('84')).toBe(true);
  expect(ean.startsWith('847000')).toBe(false);
  return ean;
}

describe('spanish-pharma-national-code', () => {
  it('validates seven-digit national code check digit', () => {
    const six = '728979';
    const seven = `${six}${spanishNationalCodeCheckDigit(six)}`;
    expect(isValidSpanishNationalCodeSevenDigits(seven)).toBe(true);
  });

  it('extracts CN from pharma NTIN EAN-13 only', () => {
    const ean = ean13ForSpanishNtinCn('728979');
    expect(nationalCodeFromPharmaNtinEan13(ean)).toBe('728979');
    expect(nationalCodeFromPharmaNtinEan13(commercialSpanishEan13())).toBeNull();
  });

  it('extracts CN from GTIN-14 NTIN prefix', () => {
    const six = '612345';
    const seven = `${six}${spanishNationalCodeCheckDigit(six)}`;
    const gtin14 = `0847000${seven}`;
    expect(nationalCodeFromPharmaNtinGtin14(gtin14)).toBe('612345');
  });

  it('extracts CN from GS1 AI 712', () => {
    const six = '612345';
    const seven = `${six}${spanishNationalCodeCheckDigit(six)}`;
    expect(nationalCodeFromSpainGs1Ai712(seven)).toBe('612345');
  });
});