import { describe, expect, it } from 'vitest';
import { isLogisticsLine, logisticsLineIndices } from './medicine-box-ocr-line-roles.js';

describe('medicine-box-ocr-line-roles', () => {
  it('marks logistics labels and the following value line', () => {
    const lines = ['PARACETAMOL', 'Lote', '123456', 'Cad. 01/2029'];
    const indices = logisticsLineIndices(lines);
    expect(indices.has(1)).toBe(true);
    expect(indices.has(2)).toBe(true);
    expect(indices.has(3)).toBe(true);
    expect(isLogisticsLine('PARACETAMOL', null)).toBe(false);
  });
});