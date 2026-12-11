import { describe, expect, it } from 'vitest';
import {
  createProduct,
  deactivateProduct,
  editProductFields,
} from './product.js';

describe('product domain', () => {
  const baseInput = {
    name: 'Ibuprofeno',
    productType: 'medication',
    presentation: 'Comprimidos',
    concentration: ' 600 mg ',
    notes: '  Con comida  ',
  };

  it('rechaza el nombre vacío con product.name_missing', () => {
    const result = createProduct('id-1', { ...baseInput, name: '   ' });
    expect(result).toEqual({ kind: 'VALIDATION', code: 'product.name_missing' });
  });

  it('rechaza la presentación vacía con product.presentation_missing', () => {
    const result = createProduct('id-1', { ...baseInput, presentation: '' });
    expect(result).toEqual({
      kind: 'VALIDATION',
      code: 'product.presentation_missing',
    });
  });

  it('rechaza un nregistro CIMA inválido', () => {
    const result = createProduct('id-1', { ...baseInput, cimaNregistro: ' ABC ' });
    expect(result).toEqual({
      kind: 'VALIDATION',
      code: 'product.cima_nregistro_invalid',
    });
  });

  it('rechaza un tipo distinto con product.type_invalid', () => {
    const result = createProduct('id-1', { ...baseInput, productType: 'otro' });
    expect(result).toEqual({ kind: 'VALIDATION', code: 'product.type_invalid' });
  });

  it('recorta campos y deja opcionales vacíos como null', () => {
    const result = createProduct('id-1', {
      name: '  Omega 3  ',
      productType: 'supplement',
      presentation: ' Cápsulas ',
      concentration: ' ',
      notes: '',
    });

    expect(result).toEqual({
      id: 'id-1',
      name: 'Omega 3',
      productType: 'supplement',
      presentation: 'Cápsulas',
      concentration: null,
      notes: null,
      cimaNregistro: null,
      active: true,
    });
  });

  it('editar conserva id y active', () => {
    const existing = {
      id: 'stable-id',
      name: 'A',
      productType: 'medication' as const,
      presentation: 'Jarabe',
      concentration: null,
      notes: null,
      cimaNregistro: null,
      active: false,
    };

    const updated = editProductFields(existing, {
      name: 'A plus',
      productType: 'medication',
      presentation: 'Jarabe 100 ml',
    });

    expect(updated).toMatchObject({
      id: 'stable-id',
      active: false,
      name: 'A plus',
      presentation: 'Jarabe 100 ml',
    });
  });

  it('desactivar un inactivo devuelve el mismo producto', () => {
    const inactive = createProduct('id-2', baseInput);
    if ('kind' in inactive) {
      throw new Error('expected product');
    }
    const once = deactivateProduct(inactive);
    const twice = deactivateProduct({ ...once, active: false });
    expect(twice).toEqual({ ...once, active: false });
  });
});