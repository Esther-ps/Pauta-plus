import { describe, expect, it } from 'vitest';
import { deactivateProductUseCase } from './deactivate-product.js';
import { createFakeProductRepository } from './test-fakes.js';

describe('deactivateProductUseCase', () => {
  it('marca inactivo y el fake sigue teniendo el producto', async () => {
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

    const result = await deactivateProductUseCase({ products }, { id: '1' });

    expect(result).toMatchObject({ ok: true, value: { active: false } });
    expect(products.items).toHaveLength(1);
  });

  it('mantiene inactivo si ya lo estaba', async () => {
    const products = createFakeProductRepository([
      {
        id: '1',
        name: 'A',
        productType: 'medication',
        presentation: 'B',
        concentration: null,
        notes: null,
        cimaNregistro: null,
        active: false,
      },
    ]);

    const result = await deactivateProductUseCase({ products }, { id: '1' });

    expect(result).toMatchObject({ ok: true, value: { active: false, id: '1' } });
  });

  it('devuelve product.not_found', async () => {
    const products = createFakeProductRepository();

    const result = await deactivateProductUseCase({ products }, { id: 'x' });

    expect(result).toEqual({ ok: false, kind: 'NOT_FOUND', code: 'product.not_found' });
  });
});