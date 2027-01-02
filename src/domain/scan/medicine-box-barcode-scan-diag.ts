import type { MedicineBoxBarcodeReading } from './medicine-box-barcode-reading.js';
import {
  barcodeParseHasResolvableNationalCode,
  parseMedicineBoxBarcodes,
  type ParsedMedicineBoxBarcodes,
} from './parse-medicine-box-barcodes.js';
import { parseGs1ElementString } from './parse-gs1-element-string.js';
import { normalizeGs1BarcodeRawValue } from './normalize-gs1-barcode-raw-value.js';
import {
  SPANISH_PHARMA_NTIN_EAN13_PREFIX,
  SPANISH_PHARMA_NTIN_GTIN14_PREFIX,
  isValidSpanishNationalCodeSevenDigits,
  nationalCodeFromPharmaNtinEan13,
  nationalCodeFromSpainGs1Ai712,
} from './spanish-pharma-national-code.js';
import { isValidEan13CheckDigit } from './validate-ean-13-check-digit.js';

const GS1_GROUP_SEPARATOR = '\x1d';

/** Motivo cerrado. No incluye dígitos, lote, serie ni caducidad. */
export const DATA_MATRIX_CN_DISCARD_REASONS = [
  'not_discarded',
  'not_decoded',
  'no_gs1',
  'no_product_ai',
  'commercial_gtin',
  'ntin_check_digit_invalid',
  'ai_712_check_digit_invalid',
  'ean13_check_digit_invalid',
  'gtin_check_digit_invalid',
  'gtin_length_invalid',
  'ambiguous',
] as const;

export type DataMatrixCnDiscardReason = (typeof DATA_MATRIX_CN_DISCARD_REASONS)[number];

const DISCARD_REASON_PRIORITY: readonly DataMatrixCnDiscardReason[] = [
  'ntin_check_digit_invalid',
  'ai_712_check_digit_invalid',
  'ean13_check_digit_invalid',
  'gtin_check_digit_invalid',
  'commercial_gtin',
  'gtin_length_invalid',
  'no_product_ai',
  'no_gs1',
  'not_decoded',
];

export type MedicineBoxBarcodeNativeScanDiag = Readonly<{
  fullFrameDataMatrix: boolean;
  regionCropAttempted: boolean;
  regionCropDataMatrix: boolean;
  ean13Count: number;
  dataMatrixCount: number;
}>;

export type MedicineBoxBarcodeScanDiag = Readonly<{
  dataMatrixDetected: boolean;
  dataMatrixDecoded: boolean;
  gs1Parsed: boolean;
  nationalCodeExtracted: boolean;
  /** CN de seis dígitos salido solo de lecturas Data Matrix. No incluye el EAN-13. */
  dataMatrixNationalCodeExtracted: boolean;
  dataMatrixHasAi01: boolean;
  dataMatrixHasAi712: boolean;
  dataMatrixGtinHasNtinPrefix: boolean;
  dataMatrixCheckDigitValid: boolean;
  dataMatrixHasGsSeparator: boolean;
  dataMatrixCnDiscardReason: DataMatrixCnDiscardReason;
  regionCropAttempted: boolean;
  regionCropDataMatrix: boolean;
  ean13ReadingCount: number;
  dataMatrixReadingCount: number;
  ambiguousNationalCodes: boolean;
}>;

export function buildMedicineBoxBarcodeScanDiag(
  readings: readonly MedicineBoxBarcodeReading[],
  parse: ParsedMedicineBoxBarcodes,
  native?: MedicineBoxBarcodeNativeScanDiag | null,
): MedicineBoxBarcodeScanDiag {
  const ean13ReadingCount = readings.filter((reading) => reading.format === 'ean_13').length;
  const dataMatrixReadings = readings.filter((reading) => reading.format === 'data_matrix');
  const dataMatrixReadingCount = dataMatrixReadings.length;

  let gs1Parsed = false;
  for (const reading of dataMatrixReadings) {
    const normalized = normalizeGs1BarcodeRawValue(reading.rawValue);
    const parsed = parseGs1ElementString(normalized);
    if (Object.keys(parsed.byAi).length > 0) {
      gs1Parsed = true;
      break;
    }
  }

  const dataMatrixDecoded = dataMatrixReadings.some(
    (reading) => reading.rawValue.trim().length > 0,
  );
  const nationalCodeExtracted = parse.nationalCodeCandidates.length > 0;
  const dataMatrixParse = parseMedicineBoxBarcodes(dataMatrixReadings);
  const dataMatrixNationalCodeExtracted = barcodeParseHasResolvableNationalCode(dataMatrixParse);
  const productAi = dataMatrixProductAiDiag(
    dataMatrixReadings,
    dataMatrixNationalCodeExtracted,
    dataMatrixParse.ambiguousNationalCodes,
  );

  return {
    dataMatrixDetected:
      dataMatrixReadingCount > 0 ||
      Boolean(native?.fullFrameDataMatrix) ||
      Boolean(native?.regionCropDataMatrix),
    dataMatrixDecoded,
    gs1Parsed,
    nationalCodeExtracted,
    dataMatrixNationalCodeExtracted,
    dataMatrixHasAi01: productAi.hasAi01,
    dataMatrixHasAi712: productAi.hasAi712,
    dataMatrixGtinHasNtinPrefix: productAi.gtinHasNtinPrefix,
    dataMatrixCheckDigitValid: productAi.checkValid,
    dataMatrixHasGsSeparator: productAi.hasGsSeparator,
    dataMatrixCnDiscardReason: productAi.discardReason,
    regionCropAttempted: native?.regionCropAttempted ?? false,
    regionCropDataMatrix: native?.regionCropDataMatrix ?? false,
    ean13ReadingCount,
    dataMatrixReadingCount,
    ambiguousNationalCodes: parse.ambiguousNationalCodes,
  };
}

type DataMatrixReadingDiag = Readonly<{
  hasAi01: boolean;
  hasAi712: boolean;
  gtinHasNtinPrefix: boolean;
  checkApplicable: boolean;
  checkValid: boolean;
  hasGsSeparator: boolean;
  discardReason: DataMatrixCnDiscardReason;
}>;

function dataMatrixProductAiDiag(
  readings: readonly MedicineBoxBarcodeReading[],
  nationalCodeExtracted: boolean,
  ambiguousNationalCodes: boolean,
): DataMatrixReadingDiag {
  const decoded = readings.filter((reading) => reading.rawValue.trim().length > 0);
  if (decoded.length === 0) {
    return {
      hasAi01: false,
      hasAi712: false,
      gtinHasNtinPrefix: false,
      checkApplicable: false,
      checkValid: false,
      hasGsSeparator: false,
      discardReason: 'not_decoded',
    };
  }

  const parts = decoded.map(classifyDataMatrixReading);
  const applicable = parts.filter((part) => part.checkApplicable);
  return {
    hasAi01: parts.some((part) => part.hasAi01),
    hasAi712: parts.some((part) => part.hasAi712),
    gtinHasNtinPrefix: parts.some((part) => part.gtinHasNtinPrefix),
    checkApplicable: applicable.length > 0,
    checkValid: applicable.length > 0 && applicable.every((part) => part.checkValid),
    hasGsSeparator: parts.some((part) => part.hasGsSeparator),
    discardReason: aggregateDiscardReason(
      parts.map((part) => part.discardReason),
      nationalCodeExtracted,
      ambiguousNationalCodes,
    ),
  };
}

function aggregateDiscardReason(
  reasons: readonly DataMatrixCnDiscardReason[],
  nationalCodeExtracted: boolean,
  ambiguousNationalCodes: boolean,
): DataMatrixCnDiscardReason {
  if (ambiguousNationalCodes) {
    return 'ambiguous';
  }
  if (nationalCodeExtracted) {
    return 'not_discarded';
  }
  for (const reason of DISCARD_REASON_PRIORITY) {
    if (reasons.includes(reason)) {
      return reason;
    }
  }
  return 'not_decoded';
}

function classifyDataMatrixReading(reading: MedicineBoxBarcodeReading): DataMatrixReadingDiag {
  const normalized = normalizeGs1BarcodeRawValue(reading.rawValue);
  const hasGsSeparator =
    reading.rawValue.includes(GS1_GROUP_SEPARATOR) || normalized.includes(GS1_GROUP_SEPARATOR);
  const parsed = parseGs1ElementString(normalized);
  const ai01 = parsed.byAi['01'] ?? '';
  const ai712 = parsed.byAi['712'] ?? '';
  const hasAi01 = ai01.length > 0;
  const hasAi712 = ai712.length > 0;
  const gtinDigits = ai01.replace(/\D/g, '');
  const gtin14 = gtinDigits.length === 14 ? gtinDigits : gtinDigits.length === 13 ? `0${gtinDigits}` : '';
  const gtinHasNtinPrefix = gtin14.startsWith(SPANISH_PHARMA_NTIN_GTIN14_PREFIX);
  const base = {
    hasAi01,
    hasAi712,
    gtinHasNtinPrefix,
    hasGsSeparator,
  };

  if (Object.keys(parsed.byAi).length === 0) {
    return { ...base, checkApplicable: false, checkValid: false, discardReason: 'no_gs1' };
  }

  if (hasAi712 && nationalCodeFromSpainGs1Ai712(ai712) !== null) {
    return { ...base, checkApplicable: true, checkValid: true, discardReason: 'not_discarded' };
  }

  if (hasAi01 && gtinDigits.length === 14 && gtinDigits.startsWith(SPANISH_PHARMA_NTIN_GTIN14_PREFIX)) {
    const valid = isValidSpanishNationalCodeSevenDigits(gtinDigits.slice(7, 14));
    return {
      ...base,
      checkApplicable: true,
      checkValid: valid,
      discardReason: valid ? 'not_discarded' : 'ntin_check_digit_invalid',
    };
  }

  if (hasAi01 && gtinDigits.length === 13) {
    const eanValid = isValidEan13CheckDigit(gtinDigits);
    if (!eanValid) {
      return {
        ...base,
        checkApplicable: true,
        checkValid: false,
        discardReason: 'ean13_check_digit_invalid',
      };
    }
    const ntin = gtinDigits.startsWith(SPANISH_PHARMA_NTIN_EAN13_PREFIX)
      && nationalCodeFromPharmaNtinEan13(gtinDigits) !== null;
    return {
      ...base,
      checkApplicable: true,
      checkValid: true,
      discardReason: ntin ? 'not_discarded' : 'commercial_gtin',
    };
  }

  if (hasAi01 && gtinDigits.length === 14) {
    const valid = isValidGtin14CheckDigit(gtinDigits);
    return {
      ...base,
      checkApplicable: true,
      checkValid: valid,
      discardReason: valid ? 'commercial_gtin' : 'gtin_check_digit_invalid',
    };
  }

  if (hasAi01) {
    return { ...base, checkApplicable: false, checkValid: false, discardReason: 'gtin_length_invalid' };
  }

  if (hasAi712) {
    return {
      ...base,
      checkApplicable: true,
      checkValid: false,
      discardReason: 'ai_712_check_digit_invalid',
    };
  }

  return { ...base, checkApplicable: false, checkValid: false, discardReason: 'no_product_ai' };
}

/** Dígito de control GS1 de un GTIN-14. No deriva un código nacional. */
function isValidGtin14CheckDigit(digits14: string): boolean {
  if (!/^\d{14}$/.test(digits14)) {
    return false;
  }
  let sum = 0;
  for (let index = 0; index < 13; index += 1) {
    const digit = Number(digits14[index]);
    sum += index % 2 === 0 ? digit * 3 : digit;
  }
  const check = (10 - (sum % 10)) % 10;
  return check === Number(digits14[13]);
}