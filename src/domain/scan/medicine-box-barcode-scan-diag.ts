import type { MedicineBoxBarcodeReading } from './medicine-box-barcode-reading.js';
import {
  barcodeParseHasResolvableNationalCode,
  parseMedicineBoxBarcodes,
  type ParsedMedicineBoxBarcodes,
} from './parse-medicine-box-barcodes.js';
import { parseGs1ElementString } from './parse-gs1-element-string.js';
import { normalizeGs1BarcodeRawValue } from './normalize-gs1-barcode-raw-value.js';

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
  const dataMatrixNationalCodeExtracted = barcodeParseHasResolvableNationalCode(
    parseMedicineBoxBarcodes(dataMatrixReadings),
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
    regionCropAttempted: native?.regionCropAttempted ?? false,
    regionCropDataMatrix: native?.regionCropDataMatrix ?? false,
    ean13ReadingCount,
    dataMatrixReadingCount,
    ambiguousNationalCodes: parse.ambiguousNationalCodes,
  };
}