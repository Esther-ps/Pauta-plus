import { describe, expect, it } from 'vitest';
import type { CimaMedicineDetail } from '../../domain/cima/cima-medicine-detail.js';
import { cimaFail, cimaOk } from '../../domain/cima/cima-query-result.js';
import type { CimaMedicinesPort } from '../../domain/cima/cima-medicines-port.js';
import { cimaNotFound, cimaUnavailable } from '../../domain/errors/catalog.js';
import type { Product } from '../../domain/products/product.js';
import { registerProductFromCima } from './register-product-from-cima.js';
import {
  createFakeConsentRepository,
  createFakeProductRepository,
  grantedConsent,
} from './test-fakes.js';

const detail: CimaMedicineDetail = {
  nregistro: '51347',
  commercialName: 'ASPIRINA C 400 mg/240 mg COMPRIMIDOS EFERVESCENTES',
  activeIngredients: [{ name: 'ACETILSALICILICO ACIDO', amount: '400', unit: 'mg' }],
  activeIngredientsText: 'ACETILSALICILICO ACIDO',
  dose: '400 mg',
  pharmaceuticalForm: 'COMPRIMIDO EFERVESCENTE',
  simplifiedPharmaceuticalForm: 'COMPRIMIDO EFERVESCENTE',
  administrationRoutes: ['VÍA ORAL'],
  presentations: [
    {
      nationalCode: '712729',
      name: 'ASPIRINA C , 10 comprimidos',
      marketed: true,
    },
  ],
  prescriptionConditions: 'Sin Receta',
  holderLaboratory: 'Bayer Hispania S.L.',
  documents: [],
  photos: [],
};

function createCimaStub(overrides: Partial<CimaMedicinesPort> = {}): CimaMedicinesPort {
  return {
    findMedicines: overrides.findMedicines ?? (async () => cimaFail(cimaUnavailable())),
    findMedicine:
      overrides.findMedicine ??
      (async () => cimaOk(detail)),
  };
}

describe('registerProductFromCima', () => {
  it('crea un medicamento activo con el vínculo CIMA y la presentación elegida', async () => {
    const products = createFakeProductRepository();
    const consent = createFakeConsentRepository(grantedConsent());
    const ids = { next: () => 'med-cima-1' };

    const result = await registerProductFromCima(
      { products, consent, ids, cima: createCimaStub() },
      { nregistro: '51347', presentationNationalCode: '712729' },
    );

    expect(result).toMatchObject({
      ok: true,
      value: {
        id: 'med-cima-1',
        name: detail.commercialName,
        presentation: detail.presentations[0].name,
        active: true,
      },
    });
    expect(products.items[0]?.cimaNregistro).toBe('51347');
    expect(products.items[0]?.productType).toBe('medication');
  });

  it('reactiva un medicamento desactivado con el mismo nregistro y conserva el id', async () => {
    const existing: Product = {
      id: 'med-archived',
      name: 'Nombre antiguo',
      productType: 'medication',
      presentation: 'Antigua',
      concentration: null,
      notes: 'historial',
      cimaNregistro: '51347',
      active: false,
    };
    const products = createFakeProductRepository([existing]);
    const consent = createFakeConsentRepository(grantedConsent());
    const ids = { next: () => 'should-not-be-used' };

    const result = await registerProductFromCima(
      { products, consent, ids, cima: createCimaStub() },
      { nregistro: '51347', presentationNationalCode: '712729' },
    );

    expect(result).toMatchObject({
      ok: true,
      value: {
        id: 'med-archived',
        name: detail.commercialName,
        presentation: detail.presentations[0].name,
        active: true,
      },
    });
    expect(products.items).toHaveLength(1);
    expect(products.items[0]?.id).toBe('med-archived');
    expect(ids.next()).toBe('should-not-be-used');
  });

  it('rechaza duplicado activo por el mismo nregistro', async () => {
    const existing: Product = {
      id: 'old',
      name: 'Previo',
      productType: 'medication',
      presentation: 'X',
      concentration: null,
      notes: null,
      cimaNregistro: '51347',
      active: true,
    };
    const products = createFakeProductRepository([existing]);
    const consent = createFakeConsentRepository(grantedConsent());

    const result = await registerProductFromCima(
      { products, consent, ids: { next: () => 'new' }, cima: createCimaStub() },
      { nregistro: '51347' },
    );

    expect(result).toEqual({ ok: false, kind: 'CONFLICT', code: 'product.cima_duplicate' });
    expect(products.items).toHaveLength(1);
  });

  it('exige consentimiento vigente', async () => {
    const products = createFakeProductRepository();
    const consent = createFakeConsentRepository(null);

    const result = await registerProductFromCima(
      { products, consent, ids: { next: () => 'id' }, cima: createCimaStub() },
      { nregistro: '51347' },
    );

    expect(result).toEqual({ ok: false, kind: 'CONFLICT', code: 'consent.required' });
  });

  it('propaga no encontrado en CIMA', async () => {
    const products = createFakeProductRepository();
    const consent = createFakeConsentRepository(grantedConsent());

    const result = await registerProductFromCima(
      {
        products,
        consent,
        ids: { next: () => 'id' },
        cima: createCimaStub({
          findMedicine: async () => cimaFail(cimaNotFound()),
        }),
      },
      { nregistro: '99999' },
    );

    expect(result).toEqual({ ok: false, kind: 'NOT_FOUND', code: 'cima.not_found' });
  });
});