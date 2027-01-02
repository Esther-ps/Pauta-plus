import type { MedicineBoxBarcodeScanDiag } from '../../domain/scan/medicine-box-barcode-scan-diag.js';
import { isScanLocalDiagEnabled } from '../../application/scan/scan-evaluation-image-diag.js';
import {
  SCAN_BARCODE_DIAG_DETECTED,
  SCAN_BARCODE_DIAG_DECODED,
  SCAN_BARCODE_DIAG_GS1,
  SCAN_BARCODE_DIAG_NATIONAL_CODE,
  SCAN_BARCODE_DIAG_DM_NATIONAL_CODE,
  SCAN_BARCODE_DIAG_AI_01,
  SCAN_BARCODE_DIAG_AI_712,
  SCAN_BARCODE_DIAG_NTIN_PREFIX,
  SCAN_BARCODE_DIAG_CHECK_DIGIT,
  SCAN_BARCODE_DIAG_GS_SEPARATOR,
  SCAN_BARCODE_DIAG_DISCARD,
  SCAN_BARCODE_DIAG_DISCARD_LABEL,
  SCAN_BARCODE_DIAG_REGION_CROP,
  SCAN_BARCODE_DIAG_TITLE,
} from './scan-content.js';

type BarcodeScanDiagPanelProps = Readonly<{
  diag: MedicineBoxBarcodeScanDiag | null;
}>;

function yesNo(value: boolean): string {
  return value ? 'sí' : 'no';
}

export function BarcodeScanDiagPanel({ diag }: BarcodeScanDiagPanelProps) {
  if (!isScanLocalDiagEnabled() || diag === null) {
    return null;
  }

  return (
    <aside className="rounded-box border border-base-300 bg-base-100 p-3 text-xs text-base-content shadow-sm">
      <p className="font-semibold text-base-content">{SCAN_BARCODE_DIAG_TITLE}</p>
      <ul className="mt-2 space-y-1">
        <li>
          {SCAN_BARCODE_DIAG_DETECTED}: {yesNo(diag.dataMatrixDetected)}
        </li>
        <li>
          {SCAN_BARCODE_DIAG_DECODED}: {yesNo(diag.dataMatrixDecoded)}
        </li>
        <li>
          {SCAN_BARCODE_DIAG_GS1}: {yesNo(diag.gs1Parsed)}
        </li>
        <li>
          {SCAN_BARCODE_DIAG_NATIONAL_CODE}: {yesNo(diag.nationalCodeExtracted)}
        </li>
        <li>
          {SCAN_BARCODE_DIAG_DM_NATIONAL_CODE}: {yesNo(diag.dataMatrixNationalCodeExtracted)}
        </li>
        <li>
          {SCAN_BARCODE_DIAG_AI_01}: {yesNo(diag.dataMatrixHasAi01)}
        </li>
        <li>
          {SCAN_BARCODE_DIAG_AI_712}: {yesNo(diag.dataMatrixHasAi712)}
        </li>
        <li>
          {SCAN_BARCODE_DIAG_NTIN_PREFIX}: {yesNo(diag.dataMatrixGtinHasNtinPrefix)}
        </li>
        <li>
          {SCAN_BARCODE_DIAG_CHECK_DIGIT}: {yesNo(diag.dataMatrixCheckDigitValid)}
        </li>
        <li>
          {SCAN_BARCODE_DIAG_GS_SEPARATOR}: {yesNo(diag.dataMatrixHasGsSeparator)}
        </li>
        <li>
          {SCAN_BARCODE_DIAG_DISCARD}: {SCAN_BARCODE_DIAG_DISCARD_LABEL[diag.dataMatrixCnDiscardReason]}
        </li>
        <li>
          {SCAN_BARCODE_DIAG_REGION_CROP}: {yesNo(diag.regionCropAttempted)} / DM en recorte:{' '}
          {yesNo(diag.regionCropDataMatrix)}
        </li>
        <li>
          Lecturas EAN-13: {diag.ean13ReadingCount} · Data Matrix: {diag.dataMatrixReadingCount}
        </li>
      </ul>
    </aside>
  );
}