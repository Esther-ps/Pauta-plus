import { describe, expect, it } from 'vitest';
import { deleteProduct } from './delete-product.js';
import { createFakeProductRepository } from './test-fakes.js';

describe('deleteProduct', () => {
  it('elimina el producto del repositorio', async () => {
    const products = createFakeProductRepository([
      {
        id: '1',
        name: 'A',
        productType: 'medication',
        presentation: 'B',
        concentration: null,
        notes: null,
        cimaNregistro: null,
        active: true,
      },
    ]);

    const result = await deleteProduct({ products }, { id: '1' });

    expect(result).toMatchObject({ ok: true, value: { id: '1' } });
    expect(products.items).toHaveLength(0);
  });

  it('devuelve product.not_found', async () => {
    const products = createFakeProductRepository();

    const result = await deleteProduct({ products }, { id: 'missing' });

    expect(result).toEqual({ ok: false, kind: 'NOT_FOUND', code: 'product.not_found' });
  });
});