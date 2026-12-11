import { describe, expect, it } from 'vitest';
import { buildCimaMedicineSearchQuery } from './cima-medicine-search.js';

describe('buildCimaMedicineSearchQuery', () => {
  it('recorta el texto y fija la página por defecto', () => {
    const query = buildCimaMedicineSearchQuery('commercial_name', '  ibuprofeno  ');
    expect(query).toEqual({
      mode: 'commercial_name',
      text: 'ibuprofeno',
      page: 1,
    });
  });

  it('rechaza búsqueda vacía con cima.search_text_missing', () => {
    const query = buildCimaMedicineSearchQuery('active_ingredient', '   ');
    expect(query).toEqual({
      kind: 'VALIDATION',
      code: 'cima.search_text_missing',
    });
  });
});