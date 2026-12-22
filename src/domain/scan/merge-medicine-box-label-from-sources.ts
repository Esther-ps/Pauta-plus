import type { MedicineBoxLabel } from './medicine-box-label.js';
import type { ParsedMedicineBoxBarcodes } from './parse-medicine-box-barcodes.js';

export type MedicineBoxNationalCodeProvenance = 'ocr' | 'barcode' | 'none';

export type MergedMedicineBoxLabel = Readonly<{
  label: MedicineBoxLabel;
  nationalCodeConflict: boolean;
  nationalCodeProvenance: MedicineBoxNationalCodeProvenance;
  ocrNationalCode: string | null;
  barcodeNationalCode: string | null;
}>;

function normalizeSixDigitCn(value: string | null | undefined): string | null {
  if (value === null || value === undefined) {
    return null;
  }
  const trimmed = value.trim();
  if (!/^\d{6}$/.test(trimmed)) {
    return null;
  }
  return trimmed;
}

function resolveBarcodeNationalCode(parse: ParsedMedicineBoxBarcodes): string | null {
  if (parse.ambiguousNationalCodes || parse.nationalCodeCandidates.length === 0) {
    return null;
  }
  return parse.nationalCodeCandidates[0] ?? null;
}

export function mergeMedicineBoxLabelFromSources(
  ocrLabel: MedicineBoxLabel,
  barcodeParse: ParsedMedicineBoxBarcodes,
): MergedMedicineBoxLabel {
  const ocrNationalCode = normalizeSixDigitCn(ocrLabel.nationalCode);
  const barcodeNationalCode = resolveBarcodeNationalCode(barcodeParse);

  const nationalCodeConflict =
    ocrNationalCode !== null &&
    barcodeNationalCode !== null &&
    ocrNationalCode !== barcodeNationalCode;

  let nationalCode: string | null = ocrNationalCode;
  let nationalCodeProvenance: MedicineBoxNationalCodeProvenance =
    ocrNationalCode !== null ? 'ocr' : 'none';

  if (nationalCodeConflict) {
    nationalCode = ocrNationalCode;
    nationalCodeProvenance = 'ocr';
  } else if (barcodeNationalCode !== null) {
    nationalCode = barcodeNationalCode;
    nationalCodeProvenance = 'barcode';
  } else if (ocrNationalCode === null) {
    nationalCode = null;
    nationalCodeProvenance = 'none';
  }

  return {
    label: { ...ocrLabel, nationalCode },
    nationalCodeConflict,
    nationalCodeProvenance,
    ocrNationalCode,
    barcodeNationalCode,
  };
}