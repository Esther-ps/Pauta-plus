import { describe, expect, it } from 'vitest';
import { editProduct } from './edit-product.js';
import { createFakeProductRepository } from './test-fakes.js';

describe('editProduct', () => {
  const existing = {
    id: 'keep-id',
    name: 'Old',
    productType: 'medication' as const,
    presentation: 'Jarabe',
    concentration: null,
    notes: null,
    cimaNregistro: null,
    active: false,
  };

  it('cambia el nombre y conserva el id y el estado', async () => {
    const products = createFakeProductRepository([existing]);

    const result = await editProduct(
      { products },
      {
        id: 'keep-id',
        name: 'New',
        productType: 'medication',
        presentation: 'Jarabe 200 ml',
      },
    );

    expect(result).toMatchObject({
      ok: true,
      value: { id: 'keep-id', name: 'New', active: false },
    });
  });

  it('devuelve product.not_found', async () => {
    const products = createFakeProductRepository();

    const result = await editProduct(
      { products },
      {
        id: 'missing',
        name: 'X',
        productType: 'medication',
        presentation: 'Y',
      },
    );

    expect(result).toEqual({ ok: false, kind: 'NOT_FOUND', code: 'product.not_found' });
  });
});