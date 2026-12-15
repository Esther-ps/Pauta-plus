import { describe, expect, it } from 'vitest';
import { extractProductPackQuantity, formatProductDisplay } from './format-product-display.js';

describe('formatProductDisplay', () => {
  it('formats typical CIMA catalog name', () => {
    const result = formatProductDisplay(
      'ALMAX 500 mg COMPRIMIDOS MASTICABLES,18 comprimidos',
      'medication',
      '18 comprimidos',
    );
    expect(result.title).toBe('Almax 500 mg');
    expect(result.subtitle).toContain('Medicamento');
    expect(result.subtitle.toLowerCase()).toContain('comprimidos masticables');
  });

  it('keeps user-entered short names', () => {
    const result = formatProductDisplay('VIT D', 'supplement', 'cápsulas');
    expect(result.title).toBe('VIT D');
    expect(result.subtitle).toBe('Suplemento · Cápsulas');
  });

  it('falls back to full name when unsure', () => {
    const result = formatProductDisplay('Mi producto casero', 'medication', 'frasco 100 ml');
    expect(result.title).toBe('Mi producto casero');
    expect(result.subtitle).toContain('Medicamento');
  });

  it('does not title-case manual names that lack catalog form keywords', () => {
    const result = formatProductDisplay('PARACETAMOL CASA', 'medication', 'sobres');
    expect(result.title).toBe('PARACETAMOL CASA');
  });
});

describe('extractProductPackQuantity', () => {
  it('reads count from presentation', () => {
    expect(extractProductPackQuantity('18 comprimidos')).toEqual({ amount: '18', unitLabel: 'unidades' });
  });

  it('falls back to catalog name tail', () => {
    expect(extractProductPackQuantity('', 'ALMAX 500 mg COMPRIMIDOS,18 comprimidos')).toEqual({
      amount: '18',
      unitLabel: 'unidades',
    });
  });
});