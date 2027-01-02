import { isValidEan13CheckDigit } from './validate-ean-13-check-digit.js';

/** Prefijo NTIN Farmaindustria (GS1 España) en GTIN-14 / Data Matrix AI (01). */
export const SPANISH_PHARMA_NTIN_GTIN14_PREFIX = '0847000';

/** Prefijo NTIN en EAN-13 impreso en envases (6 dígitos + CN + dígito EAN). */
export const SPANISH_PHARMA_NTIN_EAN13_PREFIX = '847000';

/**
 * Suma ponderada del prefijo NTIN `847000` (pesos 1, 3, 1, 3, 1, 3).
 * El dígito de control del CN continúa esa serie sobre los seis dígitos.
 */
export const SPANISH_PHARMA_NTIN_PREFIX_WEIGHTED_SUM = 27;

/**
 * Dígito de control del código nacional español.
 * Incluye la suma ponderada del prefijo farmacéutico `847000`.
 */
export function spanishNationalCodeCheckDigit(sixDigits: string): number | null {
  if (!/^\d{6}$/.test(sixDigits)) {
    return null;
  }
  let sum = SPANISH_PHARMA_NTIN_PREFIX_WEIGHTED_SUM;
  for (let index = 0; index < 6; index += 1) {
    const digit = Number(sixDigits[index]);
    sum += index % 2 === 0 ? digit : digit * 3;
  }
  return (10 - (sum % 10)) % 10;
}

export function isValidSpanishNationalCodeSevenDigits(sevenDigits: string): boolean {
  if (!/^\d{7}$/.test(sevenDigits)) {
    return false;
  }
  const body = sevenDigits.slice(0, 6);
  const control = Number(sevenDigits[6]);
  const expected = spanishNationalCodeCheckDigit(body);
  return expected !== null && expected === control;
}

export function sixDigitCnFromSevenDigits(sevenDigits: string): string | null {
  if (!isValidSpanishNationalCodeSevenDigits(sevenDigits)) {
    return null;
  }
  return sevenDigits.slice(0, 6);
}

/**
 * EAN-13 con estructura NTIN nacional (847000 + CN 6 dígitos + dígito EAN).
 * No aplica a GTIN comerciales españoles (843…, 841… sin NTIN).
 */
export function nationalCodeFromPharmaNtinEan13(ean13: string): string | null {
  if (!/^\d{13}$/.test(ean13) || !isValidEan13CheckDigit(ean13)) {
    return null;
  }
  if (!ean13.startsWith(SPANISH_PHARMA_NTIN_EAN13_PREFIX)) {
    return null;
  }
  const six = ean13.slice(6, 12);
  if (!/^\d{6}$/.test(six)) {
    return null;
  }
  return six;
}

/**
 * GTIN-14 / NTIN completo 0847000 + CN (7 dígitos con control).
 */
export function nationalCodeFromPharmaNtinGtin14(gtin14: string): string | null {
  if (!/^\d{14}$/.test(gtin14)) {
    return null;
  }
  if (!gtin14.startsWith(SPANISH_PHARMA_NTIN_GTIN14_PREFIX)) {
    return null;
  }
  const seven = gtin14.slice(7, 14);
  return sixDigitCnFromSevenDigits(seven);
}

export function nationalCodeFromSpainGs1Ai712(value: string): string | null {
  const digits = value.replace(/\D/g, '');
  if (digits.length < 7) {
    return null;
  }
  const seven = digits.slice(0, 7);
  return sixDigitCnFromSevenDigits(seven);
}