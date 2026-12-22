import type { MedicineBoxBarcodeReading } from './medicine-box-barcode-reading.js';
import { normalizeGs1BarcodeRawValue } from './normalize-gs1-barcode-raw-value.js';
import {
  gs1PayloadHasRestrictedProductMetadata,
  parseGs1ElementString,
} from './parse-gs1-element-string.js';
import {
  nationalCodeFromPharmaNtinEan13,
  nationalCodeFromPharmaNtinGtin14,
  nationalCodeFromSpainGs1Ai712,
} from './spanish-pharma-national-code.js';
import { isValidEan13CheckDigit } from './validate-ean-13-check-digit.js';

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

function nationalCodeFromEan13Reading(rawValue: string): string | null {
  const digits = digitsOnly(rawValue);
  if (digits.length !== 13) {
    return null;
  }
  return nationalCodeFromPharmaNtinEan13(digits);
}

function nationalCodeFromDataMatrixReading(rawValue: string): string | null {
  const parsed = parseGs1ElementString(normalizeGs1BarcodeRawValue(rawValue));
  const ai712 = parsed.byAi['712'];
  if (ai712) {
    const from712 = nationalCodeFromSpainGs1Ai712(ai712);
    if (from712 !== null) {
      return from712;
    }
  }

  const gtin01 = parsed.byAi['01'];
  if (gtin01) {
    const gtin14 = digitsOnly(gtin01);
    if (gtin14.length === 14) {
      const fromNtin = nationalCodeFromPharmaNtinGtin14(gtin14);
      if (fromNtin !== null) {
        return fromNtin;
      }
    }
    if (gtin14.length === 13 && isValidEan13CheckDigit(gtin14)) {
      return nationalCodeFromPharmaNtinEan13(gtin14);
    }
  }

  return null;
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

    if (reading.format === 'data_matrix') {
      const gs1 = parseGs1ElementString(normalizeGs1BarcodeRawValue(reading.rawValue));
      if (gs1PayloadHasRestrictedProductMetadata(gs1.byAi)) {
        ignoredRestrictedGs1Elements = true;
      }
      const cn = nationalCodeFromDataMatrixReading(reading.rawValue);
      if (cn !== null) {
        codes.push(cn);
      }
    }
  }

  const nationalCodeCandidates = uniqueSixDigitCodes(codes);
  return {
    nationalCodeCandidates,
    ambiguousNationalCodes: nationalCodeCandidates.length > 1,
    ignoredRestrictedGs1Elements,
  };
}

export function barcodeParseHasResolvableNationalCode(parse: ParsedMedicineBoxBarcodes): boolean {
  return (
    !parse.ambiguousNationalCodes && parse.nationalCodeCandidates.length === 1
  );
}