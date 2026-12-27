import { describe, expect, it } from 'vitest';
import { resolveMedicineBoxConcentration } from './extract-medicine-box-concentration.js';

function lines(text: string): string[] {
  return text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0);
}

describe('resolveMedicineBoxConcentration', () => {
  it('does not treat pack quantities as grams', () => {
    expect(resolveMedicineBoxConcentration(lines('20 gotas'))).toBeNull();
    expect(resolveMedicineBoxConcentration(lines('30 grageas'))).toBeNull();
    expect(resolveMedicineBoxConcentration(lines('30 comprimidos'))).toBeNull();
  });

  it('accepts simple and compound strengths', () => {
    expect(resolveMedicineBoxConcentration(lines('500 mg'))).toBe('500 mg');
    expect(resolveMedicineBoxConcentration(lines('100 mg/5 ml'))).toBe('100 mg/5 ml');
    expect(resolveMedicineBoxConcentration(lines('5 mg/ml'))).toBe('5 mg/ml');
    expect(resolveMedicineBoxConcentration(lines('5 mg/g'))).toBe('5 mg/g');
  });

  it('keeps dose separate from pack line on the same label', () => {
    const result = resolveMedicineBoxConcentration(lines(`JARABE X
100 mg/5 ml
20 gotas`));
    expect(result).toBe('100 mg/5 ml');
  });

  it('returns null when multiple strengths appear', () => {
    expect(resolveMedicineBoxConcentration(lines('10 mg\n20 mg'))).toBeNull();
  });

  it('accepts pack lines that start with envase de', () => {
    expect(resolveMedicineBoxConcentration(lines('Envase de 30 comprimidos'))).toBeNull();
  });

  it('treats spaced and unspaced strengths as the same concentration', () => {
    expect(resolveMedicineBoxConcentration(lines('500 mg\n500mg'))).toBe('500 mg');
    expect(resolveMedicineBoxConcentration(lines('10 mg\n20 mg'))).toBeNull();
  });
});