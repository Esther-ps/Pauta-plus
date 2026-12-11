import { describe, expect, it } from 'vitest';
import type { MedicineBoxLabel } from './medicine-box-label.js';
import { buildCimaSearchFromLabel } from './build-cima-search-from-label.js';

function label(partial: Partial<MedicineBoxLabel>): MedicineBoxLabel {
  return {
    lines: partial.lines ?? [],
    commercialName: partial.commercialName ?? null,
    activeIngredient: partial.activeIngredient ?? null,
    concentration: partial.concentration ?? null,
    presentation: partial.presentation ?? null,
    nationalCode: partial.nationalCode ?? null,
  };
}

describe('buildCimaSearchFromLabel', () => {
  it('prefers a six digit national code', () => {
    const query = buildCimaSearchFromLabel(
      label({
        nationalCode: '712729',
        commercialName: 'ASPIRINA C',
        activeIngredient: 'ACETILSALICILICO ACIDO',
      }),
    );

    expect(query).toEqual({
      mode: 'national_code',
      text: '712729',
      page: 1,
    });
  });

  it('rejects a search without name ingredient or six digit code', () => {
    const empty = buildCimaSearchFromLabel(label({}));
    expect(empty).toEqual({ kind: 'VALIDATION', code: 'cima.search_text_missing' });

    const shortCode = buildCimaSearchFromLabel(label({ nationalCode: '12345' }));
    expect(shortCode).toEqual({ kind: 'VALIDATION', code: 'cima.search_text_missing' });
  });

  it('falls back to commercial name and then active ingredient', () => {
    expect(
      buildCimaSearchFromLabel(label({ commercialName: '  Nolotil  ' })),
    ).toEqual({ mode: 'commercial_name', text: 'Nolotil', page: 1 });

    expect(
      buildCimaSearchFromLabel(label({ activeIngredient: 'ibuprofeno' })),
    ).toEqual({ mode: 'active_ingredient', text: 'ibuprofeno', page: 1 });
  });
});