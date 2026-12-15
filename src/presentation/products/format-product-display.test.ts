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
  it('reads count and unit from presentation', () => {
    expect(extractProductPackQuantity('18 comprimidos')).toEqual({
      amount: '18',
      unitLabel: 'comprimidos',
    });
  });

  it('uses singular unit for amount 1', () => {
    expect(extractProductPackQuantity('1 cápsula')).toEqual({ amount: '1', unitLabel: 'cápsula' });
  });

  it('supports decimal pack amounts', () => {
    expect(extractProductPackQuantity('2,5 ml')).toEqual({ amount: '2,5', unitLabel: 'ml' });
  });

  it('reads sobres and unidades', () => {
    expect(extractProductPackQuantity('12 sobres')).toEqual({ amount: '12', unitLabel: 'sobres' });
    expect(extractProductPackQuantity('6 unidades')).toEqual({ amount: '6', unitLabel: 'unidades' });
  });

  it('reads pack grams when not a concentration', () => {
    expect(extractProductPackQuantity('200 g')).toEqual({ amount: '200', unitLabel: 'g' });
  });

  it('falls back to catalog name tail after comma', () => {
    expect(extractProductPackQuantity('', 'ALMAX 500 mg COMPRIMIDOS,18 comprimidos')).toEqual({
      amount: '18',
      unitLabel: 'comprimidos',
    });
  });

  it('prefers presentation over catalog when both are present', () => {
    expect(
      extractProductPackQuantity('30 comprimidos', 'ALMAX 500 mg COMPRIMIDOS,18 comprimidos'),
    ).toEqual({ amount: '30', unitLabel: 'comprimidos' });
  });

  it('returns null for strength-only presentation', () => {
    expect(extractProductPackQuantity('500 mg')).toBeNull();
    expect(extractProductPackQuantity('20 mg/ml')).toBeNull();
  });

  it('returns null when only concentration appears in catalog name', () => {
    expect(extractProductPackQuantity('', 'PARACETAMOL 500 mg COMPRIMIDOS')).toBeNull();
  });

  it('returns null for ambiguous or unitless presentation', () => {
    expect(extractProductPackQuantity('comprimidos')).toBeNull();
    expect(extractProductPackQuantity('frasco')).toBeNull();
  });

  it('returns null for compound presentations such as multi-vial packs', () => {
    expect(extractProductPackQuantity('2 viales de 5 ml')).toBeNull();
    expect(extractProductPackQuantity('1 vial de 10 ml')).toBeNull();
    expect(extractProductPackQuantity('3 jeringas de 0,5 ml')).toBeNull();
    expect(extractProductPackQuantity('2 x 5 ml')).toBeNull();
    expect(extractProductPackQuantity('', 'INSULINA SOLUCION, 2 viales de 5 ml')).toBeNull();
  });
});