import { describe, expect, it } from 'vitest';
import {
  buildMedicineBoxBarcodeScanDiag,
  type MedicineBoxBarcodeNativeScanDiag,
} from './medicine-box-barcode-scan-diag.js';
import type { MedicineBoxBarcodeReading } from './medicine-box-barcode-reading.js';
import { parseMedicineBoxBarcodes } from './parse-medicine-box-barcodes.js';
import { spanishNationalCodeCheckDigit } from './spanish-pharma-national-code.js';
import { isValidEan13CheckDigit } from './validate-ean-13-check-digit.js';

const iosFullFrameNative = {
  fullFrameDataMatrix: true,
  regionCropAttempted: false,
  regionCropDataMatrix: false,
  ean13Count: 0,
  dataMatrixCount: 1,
} as const;

function syntheticNtinGtin14(six: string): string {
  const seven = `${six}${spanishNationalCodeCheckDigit(six)}`;
  return `0847000${seven}`;
}

function syntheticNtinEan13(six: string): string {
  const body = `847000${six}`;
  let sum = 0;
  for (let index = 0; index < 12; index += 1) {
    const digit = Number(body[index]);
    sum += index % 2 === 0 ? digit : digit * 3;
  }
  const ean = `${body}${(10 - (sum % 10)) % 10}`;
  expect(isValidEan13CheckDigit(ean)).toBe(true);
  return ean;
}

function diagnose(
  readings: readonly MedicineBoxBarcodeReading[],
  native: MedicineBoxBarcodeNativeScanDiag = iosFullFrameNative,
) {
  const parse = parseMedicineBoxBarcodes(readings);
  return buildMedicineBoxBarcodeScanDiag(readings, parse, native);
}

describe('buildMedicineBoxBarcodeScanDiag', () => {
  it('flags detection without GS1 when native saw data matrix but payload is empty', () => {
    const diag = buildMedicineBoxBarcodeScanDiag(
      [],
      {
        nationalCodeCandidates: [],
        ambiguousNationalCodes: false,
        ignoredRestrictedGs1Elements: false,
      },
      {
        fullFrameDataMatrix: false,
        regionCropAttempted: true,
        regionCropDataMatrix: true,
        ean13Count: 0,
        dataMatrixCount: 1,
      },
    );
    expect(diag.dataMatrixDetected).toBe(true);
    expect(diag.dataMatrixDecoded).toBe(false);
    expect(diag.regionCropDataMatrix).toBe(true);
    expect(diag.dataMatrixCnDiscardReason).toBe('not_decoded');
    expect(diag.dataMatrixHasAi01).toBe(false);
  });

  it('marks national code extracted when parse succeeded', () => {
    const six = '728979';
    const seven = `${six}${spanishNationalCodeCheckDigit(six)}`;
    const diag = buildMedicineBoxBarcodeScanDiag(
      [{ format: 'data_matrix', rawValue: `(712)${seven}` }],
      {
        nationalCodeCandidates: ['728979'],
        ambiguousNationalCodes: false,
        ignoredRestrictedGs1Elements: false,
      },
      null,
    );
    expect(diag.gs1Parsed).toBe(true);
    expect(diag.nationalCodeExtracted).toBe(true);
    expect(diag.dataMatrixNationalCodeExtracted).toBe(true);
    expect(diag.dataMatrixHasAi712).toBe(true);
    expect(diag.dataMatrixCheckDigitValid).toBe(true);
    expect(diag.dataMatrixHasGsSeparator).toBe(false);
    expect(diag.dataMatrixCnDiscardReason).toBe('not_discarded');
  });

  it('separa un Data Matrix de Vision sin payload de un EAN-13 que sí trae CN', () => {
    const diag = diagnose(
      [{ format: 'ean_13', rawValue: syntheticNtinEan13('728979') }],
      { ...iosFullFrameNative, ean13Count: 1 },
    );
    expect(diag.dataMatrixDetected).toBe(true);
    expect(diag.dataMatrixDecoded).toBe(false);
    expect(diag.gs1Parsed).toBe(false);
    expect(diag.dataMatrixNationalCodeExtracted).toBe(false);
    expect(diag.dataMatrixCnDiscardReason).toBe('not_decoded');
    expect(diag.nationalCodeExtracted).toBe(true);
    expect(diag.regionCropAttempted).toBe(false);
  });

  it('extrae el CN de un payload Vision con prefijo ]d2 y separador GS', () => {
    const gtin14 = syntheticNtinGtin14('728979');
    const diag = diagnose([
      { format: 'data_matrix', rawValue: `]d201${gtin14}\x1d10LOTX\x1d21SER1` },
    ]);
    expect(diag.dataMatrixDecoded).toBe(true);
    expect(diag.gs1Parsed).toBe(true);
    expect(diag.dataMatrixNationalCodeExtracted).toBe(true);
    expect(diag.dataMatrixHasAi01).toBe(true);
    expect(diag.dataMatrixGtinHasNtinPrefix).toBe(true);
    expect(diag.dataMatrixCheckDigitValid).toBe(true);
    expect(diag.dataMatrixHasGsSeparator).toBe(true);
    expect(diag.dataMatrixCnDiscardReason).toBe('not_discarded');
  });

  it('mantiene el CN si falta el separador GS y el AI 01 va primero', () => {
    const gtin14 = syntheticNtinGtin14('728979');
    const diag = diagnose([
      { format: 'data_matrix', rawValue: `01${gtin14}1725123110LOTX21SER1` },
    ]);
    expect(diag.gs1Parsed).toBe(true);
    expect(diag.dataMatrixNationalCodeExtracted).toBe(true);
  });

  it('no inventa el CN si falta el separador y un AI variable precede al 01', () => {
    const gtin14 = syntheticNtinGtin14('728979');
    const diag = diagnose([
      { format: 'data_matrix', rawValue: `10LOTX01${gtin14}` },
    ]);
    expect(diag.dataMatrixDecoded).toBe(true);
    expect(diag.gs1Parsed).toBe(true);
    expect(diag.dataMatrixNationalCodeExtracted).toBe(false);
    expect(diag.dataMatrixHasAi01).toBe(false);
    expect(diag.dataMatrixHasGsSeparator).toBe(false);
    expect(diag.dataMatrixCnDiscardReason).toBe('no_product_ai');
    expect(diag.nationalCodeExtracted).toBe(false);
  });

  it('no extrae CN de un GTIN comercial sin AI 712', () => {
    const diag = diagnose([
      { format: 'data_matrix', rawValue: '(01)08430000000000(17)251231(10)LOTX' },
    ]);
    expect(diag.gs1Parsed).toBe(true);
    expect(diag.dataMatrixHasAi01).toBe(true);
    expect(diag.dataMatrixGtinHasNtinPrefix).toBe(false);
    expect(diag.dataMatrixCheckDigitValid).toBe(false);
    expect(diag.dataMatrixCnDiscardReason).toBe('gtin_check_digit_invalid');
    expect(diag.dataMatrixNationalCodeExtracted).toBe(false);
    expect(diag.nationalCodeExtracted).toBe(false);
  });

  it('deja el CN vacío en un GTIN comercial con dígito de control válido', () => {
    const diag = diagnose([
      { format: 'data_matrix', rawValue: '(01)08430000000007(17)251231(10)LOTX' },
    ]);
    expect(diag.gs1Parsed).toBe(true);
    expect(diag.dataMatrixHasAi01).toBe(true);
    expect(diag.dataMatrixHasAi712).toBe(false);
    expect(diag.dataMatrixGtinHasNtinPrefix).toBe(false);
    expect(diag.dataMatrixCheckDigitValid).toBe(true);
    expect(diag.dataMatrixCnDiscardReason).toBe('commercial_gtin');
    expect(diag.dataMatrixNationalCodeExtracted).toBe(false);
  });

  it('acepta el NTIN documentado y descarta el dígito calculado sin el prefijo', () => {
    const valid = diagnose([
      { format: 'data_matrix', rawValue: '(01)08470001234568\x1d10LOTX' },
    ]);
    expect(valid.dataMatrixHasAi01).toBe(true);
    expect(valid.dataMatrixGtinHasNtinPrefix).toBe(true);
    expect(valid.dataMatrixHasGsSeparator).toBe(true);
    expect(valid.dataMatrixCheckDigitValid).toBe(true);
    expect(valid.dataMatrixCnDiscardReason).toBe('not_discarded');
    expect(valid.dataMatrixNationalCodeExtracted).toBe(true);

    const stale = diagnose([
      { format: 'data_matrix', rawValue: '0108470001234565\x1d10LOTX' },
    ]);
    expect(stale.dataMatrixHasAi01).toBe(true);
    expect(stale.dataMatrixGtinHasNtinPrefix).toBe(true);
    expect(stale.dataMatrixHasGsSeparator).toBe(true);
    expect(stale.dataMatrixCheckDigitValid).toBe(false);
    expect(stale.dataMatrixCnDiscardReason).toBe('ntin_check_digit_invalid');
    expect(stale.dataMatrixNationalCodeExtracted).toBe(false);
  });
});