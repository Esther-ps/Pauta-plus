import { describe, expect, it } from 'vitest';
import { buildMedicineBoxBarcodeScanDiag } from './medicine-box-barcode-scan-diag.js';
import { spanishNationalCodeCheckDigit } from './spanish-pharma-national-code.js';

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
  });
});