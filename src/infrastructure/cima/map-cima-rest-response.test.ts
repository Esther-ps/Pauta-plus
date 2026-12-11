import { describe, expect, it } from 'vitest';
import { mapCimaRestMedicineDetail, mapCimaRestSearchResponse } from './map-cima-rest-response.js';
import { cimaDetailFixture, cimaSearchFixture } from './fixtures/cima-rest-fixtures.js';

describe('mapCimaRestSearchResponse', () => {
  it('convierte resultados CIMA en resúmenes de dominio', () => {
    const page = mapCimaRestSearchResponse(cimaSearchFixture);
    expect(page.totalRows).toBe(2);
    expect(page.items).toHaveLength(2);
    expect(page.items[0]).toMatchObject({
      nregistro: '51347',
      commercialName: expect.stringContaining('ASPIRINA C'),
      presentationHint: 'COMPRIMIDO EFERVESCENTE',
    });
  });

  it('devuelve página vacía cuando totalFilas es cero', () => {
    const page = mapCimaRestSearchResponse({
      totalFilas: 0,
      pagina: 1,
      tamanioPagina: 200,
      resultados: [],
    });
    expect(page).toMatchObject({ totalRows: 0, items: [] });
  });
});

describe('mapCimaRestMedicineDetail', () => {
  it('mapea el detalle oficial al modelo de dominio', () => {
    const detail = mapCimaRestMedicineDetail(cimaDetailFixture);
    expect(detail).toMatchObject({
      nregistro: '51347',
      holderLaboratory: 'Bayer Hispania S.L.',
      administrationRoutes: ['VÍA ORAL'],
    });
    expect(detail?.documents).toHaveLength(2);
    expect(detail?.presentations[0]?.nationalCode).toBe('712729');
  });

  it('devuelve null si faltan identificadores obligatorios', () => {
    expect(mapCimaRestMedicineDetail({ nombre: 'Sin registro' })).toBeNull();
  });
});