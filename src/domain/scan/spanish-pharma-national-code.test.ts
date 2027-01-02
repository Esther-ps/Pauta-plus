import { describe, expect, it } from 'vitest';
import {
  SPANISH_PHARMA_NTIN_PREFIX_WEIGHTED_SUM,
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
  it('incluye la suma ponderada 27 del prefijo 847000 en el dígito de control', () => {
    let prefixSum = 0;
    for (const [index, character] of [...'847000'].entries()) {
      const digit = Number(character);
      prefixSum += index % 2 === 0 ? digit : digit * 3;
    }
    expect(prefixSum).toBe(27);
    expect(SPANISH_PHARMA_NTIN_PREFIX_WEIGHTED_SUM).toBe(27);
    expect(spanishNationalCodeCheckDigit('123456')).toBe(8);
    expect(spanishNationalCodeCheckDigit('244137')).toBe(8);
    expect(isValidSpanishNationalCodeSevenDigits('1234568')).toBe(true);
    expect(isValidSpanishNationalCodeSevenDigits('2441378')).toBe(true);
    expect(isValidSpanishNationalCodeSevenDigits('1234565')).toBe(false);
    expect(isValidSpanishNationalCodeSevenDigits('2441375')).toBe(false);
  });

  it('extracts CN from pharma NTIN EAN-13 only', () => {
    const ean = ean13ForSpanishNtinCn('728979');
    expect(nationalCodeFromPharmaNtinEan13(ean)).toBe('728979');
    expect(nationalCodeFromPharmaNtinEan13(commercialSpanishEan13())).toBeNull();
  });

  it('extrae el CN de los NTIN documentados y rechaza el dígito calculado sin el prefijo', () => {
    expect(nationalCodeFromPharmaNtinGtin14('08470001234568')).toBe('123456');
    expect(nationalCodeFromPharmaNtinGtin14('08470002441378')).toBe('244137');
    expect(nationalCodeFromPharmaNtinGtin14('08470001234565')).toBeNull();
    expect(nationalCodeFromPharmaNtinGtin14('08470002441375')).toBeNull();
  });

  it('extrae el CN del AI 712 con el mismo dígito y rechaza el dígito sin prefijo', () => {
    expect(nationalCodeFromSpainGs1Ai712('1234568')).toBe('123456');
    expect(nationalCodeFromSpainGs1Ai712('2441378')).toBe('244137');
    expect(nationalCodeFromSpainGs1Ai712('1234565')).toBeNull();
    expect(nationalCodeFromSpainGs1Ai712('2441375')).toBeNull();
  });

  it('el EAN-13 NTIN usa su propio dígito de control, no el del código nacional', () => {
    expect(nationalCodeFromPharmaNtinEan13('8470001234568')).toBe('123456');
    expect(nationalCodeFromPharmaNtinEan13('8470001234560')).toBeNull();
  });
});