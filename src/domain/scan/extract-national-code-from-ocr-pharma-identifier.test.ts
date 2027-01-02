import { describe, expect, it } from 'vitest';
import { nationalCodeFromOcrPharmaProductIdentifiers } from './extract-national-code-from-ocr-pharma-identifier.js';
import { spanishNationalCodeCheckDigit } from './spanish-pharma-national-code.js';
import { buildMedicineBoxLabel } from './build-medicine-box-label.js';

function gtin14ForCn(six: string): string {
  const seven = `${six}${spanishNationalCodeCheckDigit(six)}`;
  return `0847000${seven}`;
}

describe('nationalCodeFromOcrPharmaProductIdentifiers', () => {
  it('extracts CN from GTIN on the line after PC label', () => {
    const gtin14 = gtin14ForCn('682617');
    const lines = ['NOMBRE MEDICAMENTO', 'PC', gtin14, 'Lote ABC123'];
    expect(nationalCodeFromOcrPharmaProductIdentifiers(lines)).toBe('682617');
  });

  it('extracts CN from GTIN on the same line as GTIN label', () => {
    const gtin14 = gtin14ForCn('682617');
    expect(nationalCodeFromOcrPharmaProductIdentifiers([`GTIN ${gtin14}`])).toBe('682617');
  });

  it('extracts CN from standalone pharma NTIN digit line', () => {
    const gtin14 = gtin14ForCn('728979');
    expect(nationalCodeFromOcrPharmaProductIdentifiers([gtin14])).toBe('728979');
  });

  it('ignores lot numbers even when six digits appear', () => {
    const gtin14 = gtin14ForCn('682617');
    const lines = [`GTIN ${gtin14}`, 'Lote', '123456'];
    expect(nationalCodeFromOcrPharmaProductIdentifiers(lines)).toBe('682617');
  });

  it('ignores pharma digit runs on the line after an SN label', () => {
    const gtin14 = gtin14ForCn('728979');
    const lines = ['FERPLEX', 'SN', gtin14];
    expect(nationalCodeFromOcrPharmaProductIdentifiers(lines)).toBeNull();
  });

  it('ignores inline SN prefix lines with digit runs', () => {
    const gtin14 = gtin14ForCn('728979');
    expect(nationalCodeFromOcrPharmaProductIdentifiers([`SN ${gtin14}`])).toBeNull();
  });

  it('extracts CN from NTIN after consecutive PC and SN labels and a serial line', () => {
    const gtin14 = gtin14ForCn('682617');
    const lines = ['OMEPRAZOL 20 mg', 'PC', 'SN', gtin14, 'A1B2C3D4E5'];
    expect(nationalCodeFromOcrPharmaProductIdentifiers(lines)).toBe('682617');
  });

  it('does not treat NTIN as CN when PC and SN labels are not consecutive before it', () => {
    const gtin14 = gtin14ForCn('682617');
    const lines = ['MARCA', 'PC', 'Cad. 12/2028', 'SN', gtin14];
    expect(nationalCodeFromOcrPharmaProductIdentifiers(lines)).toBeNull();
  });

  it('ignores compact SN prefix lines with serial or NTIN digit runs', () => {
    const gtin14 = gtin14ForCn('682617');
    expect(nationalCodeFromOcrPharmaProductIdentifiers([`SN:${gtin14}`])).toBeNull();
    expect(nationalCodeFromOcrPharmaProductIdentifiers(['SN:123ABC789'])).toBeNull();
    expect(nationalCodeFromOcrPharmaProductIdentifiers([`SN.${gtin14}`])).toBeNull();
  });

  it('accepts PC and SN label variants before the printed NTIN', () => {
    const gtin14 = gtin14ForCn('682617');
    const lines = ['MARCA', 'PC:', 'SN.', gtin14];
    expect(nationalCodeFromOcrPharmaProductIdentifiers(lines)).toBe('682617');
  });

  it('lee el NTIN documentado y rechaza el dígito calculado sin el prefijo', () => {
    expect(nationalCodeFromOcrPharmaProductIdentifiers(['PC 08470001234568'])).toBe('123456');
    expect(nationalCodeFromOcrPharmaProductIdentifiers(['GTIN 08470002441378'])).toBe('244137');
    expect(nationalCodeFromOcrPharmaProductIdentifiers(['NTIN 08470001234565'])).toBeNull();
  });

  it('returns null when two distinct pharma GTINs disagree', () => {
    const a = gtin14ForCn('111111');
    const b = gtin14ForCn('222222');
    expect(nationalCodeFromOcrPharmaProductIdentifiers([`GTIN ${a}`, `NTIN ${b}`])).toBeNull();
  });
});

describe('buildMedicineBoxLabel pharma GTIN OCR', () => {
  it('fills national code from printed PC/GTIN 0847000… via buildMedicineBoxLabel', () => {
    const gtin14 = gtin14ForCn('682617');
    const raw = `OMEPRAZOL 20 mg\n30 capsulas\nPC\n${gtin14}`;
    const label = buildMedicineBoxLabel(raw);
    if ('code' in label) {
      throw new Error('expected label');
    }
    expect(label.nationalCode).toBe('682617');
  });

  it('fills national code when PC and SN labels precede the printed NTIN', () => {
    const gtin14 = gtin14ForCn('682617');
    const raw = `OMEPRAZOL 20 mg\n30 capsulas\nPC\nSN\n${gtin14}\nSER12ABC345`;
    const label = buildMedicineBoxLabel(raw);
    if ('code' in label) {
      throw new Error('expected label');
    }
    expect(label.nationalCode).toBe('682617');
    expect(label.commercialName).toBe('OMEPRAZOL');
  });
});