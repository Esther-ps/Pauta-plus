import { describe, expect, it } from 'vitest';
import type { CimaMedicineDetail } from './cima-medicine-detail.js';
import { mapCimaDetailToProductDraft } from './map-cima-detail-to-product-draft.js';

const baseDetail: CimaMedicineDetail = {
  nregistro: '51347',
  commercialName: 'ASPIRINA C 400 mg/240 mg COMPRIMIDOS EFERVESCENTES',
  activeIngredients: [
    { name: 'ACETILSALICILICO ACIDO', amount: '400', unit: 'mg' },
    { name: 'ASCORBICO ACIDO', amount: '240', unit: 'mg' },
  ],
  activeIngredientsText: 'ACETILSALICILICO ACIDO, ASCORBICO ACIDO',
  dose: '400/240 mg/mg',
  pharmaceuticalForm: 'COMPRIMIDO EFERVESCENTE',
  simplifiedPharmaceuticalForm: 'COMPRIMIDO EFERVESCENTE',
  administrationRoutes: ['VÍA ORAL'],
  presentations: [
    {
      nationalCode: '712729',
      name: 'ASPIRINA C 400 mg/240 mg COMPRIMIDOS EFERVESCENTES , 10 comprimidos',
      marketed: true,
    },
    {
      nationalCode: '651877',
      name: 'ASPIRINA C 400 mg/240 mg COMPRIMIDOS EFERVESCENTES , 20 comprimidos',
      marketed: true,
    },
  ],
  prescriptionConditions: 'Sin Receta',
  holderLaboratory: 'Bayer Hispania S.L.',
  documents: [],
  photos: [],
};

describe('mapCimaDetailToProductDraft', () => {
  it('usa la presentación elegida y conserva el nregistro', () => {
    const draft = mapCimaDetailToProductDraft(baseDetail, '651877');
    expect(draft).toMatchObject({
      productType: 'medication',
      name: baseDetail.commercialName,
      presentation: baseDetail.presentations[1].name,
      concentration: '400/240 mg/mg',
      cimaNregistro: '51347',
    });
    expect(draft.notes).toContain('CIMA nregistro: 51347');
    expect(draft.notes).toContain('Bayer Hispania S.L.');
  });

  it('precarga la única presentación comercializada disponible', () => {
    const draft = mapCimaDetailToProductDraft({
      ...baseDetail,
      presentations: [baseDetail.presentations[0]],
    });
    expect(draft.presentation).toBe(baseDetail.presentations[0].name);
  });
});