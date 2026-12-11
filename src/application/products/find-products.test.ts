import { describe, expect, it } from 'vitest';
import { findProducts } from './find-products.js';
import { createFakeProductRepository } from './test-fakes.js';

describe('findProducts', () => {
  it('devuelve activos e inactivos con su estado', async () => {
    const products = createFakeProductRepository([
      {
        id: '2',
        name: 'Zinc',
        productType: 'supplement',
        presentation: 'Cápsulas',
        concentration: null,
        notes: null,
        cimaNregistro: null,
        active: false,
      },
      {
        id: '1',
        name: 'Aspirina',
        productType: 'medication',
        presentation: 'Comprimidos',
        concentration: null,
        notes: null,
        cimaNregistro: null,
        active: true,
      },
    ]);

    const result = await findProducts({ products });

    expect(result).toEqual({
      ok: true,
      value: [
        expect.objectContaining({ name: 'Aspirina', active: true }),
        expect.objectContaining({ name: 'Zinc', active: false }),
      ],
    });
  });

  it('ordena por nombre en español y desempata por id', async () => {
    const products = createFakeProductRepository([
      {
        id: 'b',
        name: 'Ácido',
        productType: 'supplement',
        presentation: 'X',
        concentration: null,
        notes: null,
        cimaNregistro: null,
        active: true,
      },
      {
        id: 'a',
        name: 'Ácido',
        productType: 'supplement',
        presentation: 'Y',
        concentration: null,
        notes: null,
        cimaNregistro: null,
        active: true,
      },
    ]);

    const result = await findProducts({ products });
    if (!result.ok) {
      throw new Error('expected ok');
    }

    expect(result.value.map((row) => row.id)).toEqual(['a', 'b']);
  });
});