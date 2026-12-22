import { describe, expect, it } from 'vitest';
import type { CimaMedicineSummaryPage } from '../../domain/cima/cima-medicine-summary.js';
import type { MedicineBoxLabel } from '../../domain/scan/medicine-box-label.js';
import { enrichLabelFromCimaPage } from './enrich-label-from-cima-page.js';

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

function singlePage(): CimaMedicineSummaryPage {
  return {
    page: 1,
    pageSize: 25,
    totalRows: 1,
    items: [
      {
        nregistro: '51347',
        commercialName: 'ASPIRINA C',
        dose: '400 mg',
        presentationHint: '30 comprimidos',
      },
    ],
  };
}

describe('enrichLabelFromCimaPage', () => {
  it('fills empty fields only when CIMA returns a single national code match', () => {
    const enriched = enrichLabelFromCimaPage(
      label({ nationalCode: '712729', commercialName: null, concentration: null, presentation: null }),
      singlePage(),
    );

    expect(enriched).toMatchObject({
      nationalCode: '712729',
      commercialName: 'ASPIRINA C',
      concentration: '400 mg',
      presentation: '30 comprimidos',
    });
  });

  it('does not overwrite OCR text or enrich ambiguous CIMA pages', () => {
    const kept = enrichLabelFromCimaPage(
      label({
        nationalCode: '712729',
        commercialName: 'Nombre OCR',
        concentration: '500 mg',
        presentation: '20 comprimidos',
      }),
      singlePage(),
    );

    expect(kept.commercialName).toBe('Nombre OCR');
    expect(kept.concentration).toBe('500 mg');
    expect(kept.presentation).toBe('20 comprimidos');

    const byName = enrichLabelFromCimaPage(
      label({ commercialName: 'Nolotil', nationalCode: null }),
      singlePage(),
    );
    expect(byName.commercialName).toBe('Nolotil');
    expect(byName.concentration).toBeNull();

    const ambiguous: CimaMedicineSummaryPage = {
      ...singlePage(),
      totalRows: 2,
      items: [...singlePage().items, { ...singlePage().items[0], nregistro: '99999' }],
    };
    expect(enrichLabelFromCimaPage(label({ nationalCode: '712729' }), ambiguous)).toEqual(
      label({ nationalCode: '712729' }),
    );
  });
});