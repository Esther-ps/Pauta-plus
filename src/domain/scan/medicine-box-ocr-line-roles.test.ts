import { describe, expect, it } from 'vitest';
import {
  isLogisticsLine,
  lineContainsPharmaceuticalForm,
  lineLooksLikeAlphanumericIdentifierValue,
  lineLooksLikeConfidentUnlabeledActive,
  lineLooksLikeFormOnlyPresentation,
  logisticsLineIndices,
} from './medicine-box-ocr-line-roles.js';

describe('medicine-box-ocr-line-roles', () => {
  it('marks logistics labels and the following value line', () => {
    const lines = ['PARACETAMOL', 'Lote', '123456', 'Cad. 01/2029'];
    const indices = logisticsLineIndices(lines);
    expect(indices.has(1)).toBe(true);
    expect(indices.has(2)).toBe(true);
    expect(indices.has(3)).toBe(true);
    expect(isLogisticsLine('PARACETAMOL', null)).toBe(false);
  });

  it('marks CN, SN and GTIN labels and values as non-product lines', () => {
    const lines = ['MARCA', 'CN', '776773', 'SN', '99887766'];
    const indices = logisticsLineIndices(lines);
    expect(indices.has(1)).toBe(true);
    expect(indices.has(2)).toBe(true);
    expect(indices.has(3)).toBe(true);
    expect(indices.has(4)).toBe(true);
  });

  it('matches pharmaceutical forms on word boundaries only', () => {
    expect(lineContainsPharmaceuticalForm('ANGELA FORTE')).toBe(false);
    expect(lineContainsPharmaceuticalForm('Gel oral')).toBe(true);
    expect(lineLooksLikeFormOnlyPresentation('ANGELA FORTE')).toBe(false);
    expect(lineLooksLikeFormOnlyPresentation('30 capsulas')).toBe(false);
    expect(lineLooksLikeFormOnlyPresentation('Capsulas blandas')).toBe(true);
    expect(lineLooksLikeFormOnlyPresentation('Solucion oral')).toBe(true);
  });

  it('recognises uppercase INN lines and PC/SN identifier values', () => {
    expect(lineLooksLikeConfidentUnlabeledActive('HIERRO PROTEINSUCCINILATO')).toBe(true);
    expect(lineLooksLikeConfidentUnlabeledActive('Ferroglicina heptahidrato')).toBe(false);
    expect(lineLooksLikeAlphanumericIdentifierValue('8470001234567', 'PC')).toBe(true);
    expect(lineLooksLikeAlphanumericIdentifierValue('ABC123456789', 'SN')).toBe(true);
    expect(lineLooksLikeAlphanumericIdentifierValue('FERPLEX', null)).toBe(false);
  });
});