import { describe, expect, it } from 'vitest';
import { mergeMedicineBoxLabelFromSources } from './merge-medicine-box-label-from-sources.js';
import type { MedicineBoxLabel } from './medicine-box-label.js';
import type { ParsedMedicineBoxBarcodes } from './parse-medicine-box-barcodes.js';

const emptyOcrLabel: MedicineBoxLabel = {
  lines: [],
  commercialName: null,
  activeIngredient: null,
  concentration: null,
  presentation: null,
  nationalCode: null,
};

const noBarcode: ParsedMedicineBoxBarcodes = {
  nationalCodeCandidates: [],
  ambiguousNationalCodes: false,
  ignoredRestrictedGs1Elements: false,
};

describe('mergeMedicineBoxLabelFromSources', () => {
  it('prefers barcode CN when OCR has none', () => {
    const merged = mergeMedicineBoxLabelFromSources(emptyOcrLabel, {
      ...noBarcode,
      nationalCodeCandidates: ['728979'],
    });
    expect(merged.label.nationalCode).toBe('728979');
    expect(merged.nationalCodeProvenance).toBe('barcode');
    expect(merged.nationalCodeConflict).toBe(false);
  });

  it('reports conflict when OCR and barcode disagree', () => {
    const merged = mergeMedicineBoxLabelFromSources(
      { ...emptyOcrLabel, nationalCode: '111111' },
      { ...noBarcode, nationalCodeCandidates: ['222222'] },
    );
    expect(merged.nationalCodeConflict).toBe(true);
    expect(merged.nationalCodeResolutionRequired).toBe(true);
    expect(merged.label.nationalCode).toBeNull();
    expect(merged.nationalCodeProvenance).toBe('none');
    expect(merged.ocrNationalCode).toBe('111111');
    expect(merged.barcodeNationalCode).toBe('222222');
  });

  it('requires resolution when multiple barcode national codes disagree', () => {
    const merged = mergeMedicineBoxLabelFromSources(emptyOcrLabel, {
      ...noBarcode,
      nationalCodeCandidates: ['111111', '222222'],
      ambiguousNationalCodes: true,
    });
    expect(merged.nationalCodeResolutionRequired).toBe(true);
    expect(merged.label.nationalCode).toBeNull();
    expect(merged.barcodeNationalCode).toBeNull();
    expect(merged.barcodeNationalCodeCandidates).toEqual(['111111', '222222']);
  });

  it('keeps OCR-only label when barcode parse is empty', () => {
    const merged = mergeMedicineBoxLabelFromSources(
      { ...emptyOcrLabel, nationalCode: '728979' },
      noBarcode,
    );
    expect(merged.label.nationalCode).toBe('728979');
    expect(merged.nationalCodeProvenance).toBe('ocr');
  });

  it('uses barcode when both agree', () => {
    const merged = mergeMedicineBoxLabelFromSources(
      { ...emptyOcrLabel, nationalCode: '728979' },
      { ...noBarcode, nationalCodeCandidates: ['728979'] },
    );
    expect(merged.label.nationalCode).toBe('728979');
    expect(merged.nationalCodeProvenance).toBe('barcode');
  });

  it('aligns OCR GTIN-derived CN with matching barcode without conflict', () => {
    const merged = mergeMedicineBoxLabelFromSources(
      { ...emptyOcrLabel, nationalCode: '682617' },
      { ...noBarcode, nationalCodeCandidates: ['682617'] },
    );
    expect(merged.nationalCodeConflict).toBe(false);
    expect(merged.nationalCodeResolutionRequired).toBe(false);
    expect(merged.label.nationalCode).toBe('682617');
  });
});