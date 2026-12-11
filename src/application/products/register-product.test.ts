import { describe, expect, it } from 'vitest';
import { registerProduct } from './register-product.js';
import {
  createFakeConsentRepository,
  createFakeProductRepository,
  grantedConsent,
} from './test-fakes.js';

describe('registerProduct', () => {
  it('guarda medicamento y suplemento con concentración y observaciones', async () => {
    const products = createFakeProductRepository();
    const consent = createFakeConsentRepository(grantedConsent());
    const ids = { ids: ['med-1', 'sup-1'], next() { return this.ids.shift() ?? 'extra'; } };

    const med = await registerProduct(
      { products, consent, ids },
      {
        name: 'Paracetamol',
        productType: 'medication',
        presentation: 'Comprimidos',
        concentration: '500 mg',
        notes: null,
      },
    );
    const sup = await registerProduct(
      { products, consent, ids },
      {
        name: 'Vitamina D',
        productType: 'supplement',
        presentation: 'Gotas',
        concentration: null,
        notes: 'Mañana',
      },
    );

    expect(med).toMatchObject({ ok: true, value: { id: 'med-1', active: true } });
    expect(sup).toMatchObject({
      ok: true,
      value: { notes: 'Mañana', concentration: null },
    });
    expect(products.items).toHaveLength(2);
  });

  it('devuelve consent.required sin consentimiento vigente', async () => {
    const products = createFakeProductRepository();
    const consent = createFakeConsentRepository(null);

    const result = await registerProduct(
      { products, consent, ids: { next: () => 'id' } },
      {
        name: 'A',
        productType: 'medication',
        presentation: 'B',
      },
    );

    expect(result).toEqual({ ok: false, kind: 'CONFLICT', code: 'consent.required' });
    expect(products.items).toHaveLength(0);
  });

  it('guarda dos productos con el mismo nombre', async () => {
    const products = createFakeProductRepository();
    const consent = createFakeConsentRepository(grantedConsent());
    const ids = { values: ['a', 'b'], next() { return this.values.shift() ?? 'c'; } };

    await registerProduct(
      { products, consent, ids },
      { name: 'Omega', productType: 'supplement', presentation: 'A' },
    );
    await registerProduct(
      { products, consent, ids },
      { name: 'Omega', productType: 'supplement', presentation: 'B' },
    );

    expect(products.items.map((p) => p.presentation)).toEqual(['A', 'B']);
  });

  it('keeps name and presentation validation on the manual draft', async () => {
    const products = createFakeProductRepository();
    const consent = createFakeConsentRepository(grantedConsent());

    const missingName = await registerProduct(
      { products, consent, ids: { next: () => 'id' } },
      { name: '   ', productType: 'medication', presentation: 'Comprimidos' },
    );
    expect(missingName).toEqual({
      ok: false,
      kind: 'VALIDATION',
      code: 'product.name_missing',
    });

    const missingPresentation = await registerProduct(
      { products, consent, ids: { next: () => 'id-2' } },
      { name: 'Medicamento', productType: 'medication', presentation: ' ' },
    );
    expect(missingPresentation).toEqual({
      ok: false,
      kind: 'VALIDATION',
      code: 'product.presentation_missing',
    });
    expect(products.items).toHaveLength(0);
  });

  it('devuelve technical.unexpected si el repositorio falla al guardar', async () => {
    const products = createFakeProductRepository();
    products.save = async () => {
      throw new Error('db');
    };
    const consent = createFakeConsentRepository(grantedConsent());

    const result = await registerProduct(
      { products, consent, ids: { next: () => 'id' } },
      {
        name: 'A',
        productType: 'medication',
        presentation: 'B',
      },
    );

    expect(result).toEqual({ ok: false, kind: 'TECHNICAL', code: 'technical.unexpected' });
  });
});