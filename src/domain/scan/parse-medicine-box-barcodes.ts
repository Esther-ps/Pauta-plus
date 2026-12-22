import type { MedicineBoxBarcodeReading } from './medicine-box-barcode-reading.js';
import { isValidEan13CheckDigit } from './validate-ean-13-check-digit.js';

const GS1_AI_GTIN = /(?:\(01\)|01)(\d{14})/;
const DISALLOWED_GS1_AIS = new Set(['10', '17', '21']);

export type ParsedMedicineBoxBarcodes = Readonly<{
  /** Códigos nacionales de seis dígitos validados; vacío si ninguno fiable. */
  nationalCodeCandidates: readonly string[];
  /** Más de un CN distinto entre lecturas fiables. */
  ambiguousNationalCodes: boolean;
  /** Se parseó payload GS1 con AIs de lote/caducidad/serie (descartados, no expuestos). */
  ignoredRestrictedGs1Elements: boolean;
}>;

function digitsOnly(value: string): string {
  return value.replace(/\D/g, '');
}

function nationalCodeFromSpanishPharmaGtin13(gtin13: string): string | null {
  if (!isValidEan13CheckDigit(gtin13)) {
    return null;
  }
  if (!gtin13.startsWith('84')) {
    return null;
  }
  const candidate = gtin13.slice(6, 12);
  return /^\d{6}$/.test(candidate) ? candidate : null;
}

function gtin14ToGtin13(gtin14: string): string | null {
  if (!/^\d{14}$/.test(gtin14)) {
    return null;
  }
  if (gtin14.startsWith('0')) {
    const gtin13 = gtin14.slice(1);
    return gtin13.length === 13 ? gtin13 : null;
  }
  return null;
}

function nationalCodeFromGtin14(gtin14: string): string | null {
  const gtin13 = gtin14ToGtin13(gtin14);
  if (gtin13 === null) {
    return null;
  }
  return nationalCodeFromSpanishPharmaGtin13(gtin13);
}

function nationalCodeFromEan13Reading(rawValue: string): string | null {
  const digits = digitsOnly(rawValue);
  if (digits.length !== 13) {
    return null;
  }
  return nationalCodeFromSpanishPharmaGtin13(digits);
}

function hasRestrictedGs1Ais(value: string): boolean {
  const patterns = [
    /\(10\)[^(]*/,
    /\(17\)\d{6}/,
    /\(21\)[^(]*/,
    /(?:^|\x1d)10[\x1d\dA-Za-z]/,
    /(?:^|\x1d)17\d{6}/,
    /(?:^|\x1d)21/,
  ];
  for (const pattern of patterns) {
    if (pattern.test(value)) {
      return true;
    }
  }
  for (const ai of DISALLOWED_GS1_AIS) {
    const parenthesis = new RegExp(`\\(${ai}\\)`);
    if (parenthesis.test(value)) {
      return true;
    }
  }
  return false;
}

function nationalCodeFromDataMatrixGs1(rawValue: string): string | null {
  const trimmed = rawValue.trim();
  const match = trimmed.match(GS1_AI_GTIN);
  if (!match?.[1]) {
    return null;
  }
  return nationalCodeFromGtin14(match[1]);
}

function uniqueSixDigitCodes(codes: readonly string[]): string[] {
  const seen = new Set<string>();
  const ordered: string[] = [];
  for (const code of codes) {
    if (!/^\d{6}$/.test(code) || seen.has(code)) {
      continue;
    }
    seen.add(code);
    ordered.push(code);
  }
  return ordered;
}

export function parseMedicineBoxBarcodes(
  readings: readonly MedicineBoxBarcodeReading[],
): ParsedMedicineBoxBarcodes {
  const codes: string[] = [];
  let ignoredRestrictedGs1Elements = false;

  const dataMatrixFirst = [...readings].sort((left, right) => {
    if (left.format === right.format) {
      return 0;
    }
    if (left.format === 'data_matrix') {
      return -1;
    }
    return 1;
  });

  for (const reading of dataMatrixFirst) {
    if (reading.format === 'ean_13') {
      const cn = nationalCodeFromEan13Reading(reading.rawValue);
      if (cn !== null) {
        codes.push(cn);
      }
      continue;
    }

    if (hasRestrictedGs1Ais(reading.rawValue)) {
      ignoredRestrictedGs1Elements = true;
    }
    const cn = nationalCodeFromDataMatrixGs1(reading.rawValue);
    if (cn !== null) {
      codes.push(cn);
    }
  }

  const nationalCodeCandidates = uniqueSixDigitCodes(codes);
  return {
    nationalCodeCandidates,
    ambiguousNationalCodes: nationalCodeCandidates.length > 1,
    ignoredRestrictedGs1Elements,
  };
}