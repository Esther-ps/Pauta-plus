import { describe, expect, it } from 'vitest';
import type { CimaMedicineSummaryPage } from '../../domain/cima/cima-medicine-summary.js';
import type { MedicineBoxLabel } from '../../domain/scan/medicine-box-label.js';
import {
  applyCimaEnrichmentToReviewState,
  initReviewStateFromLabel,
  setReviewField,
} from './medicine-box-review-state.js';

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

function singleCimaPage(): CimaMedicineSummaryPage {
  return {
    page: 1,
    pageSize: 25,
    totalRows: 1,
    items: [
      {
        nregistro: '1',
        commercialName: 'Desde CIMA',
        dose: '10 mg',
        presentationHint: '20 comprimidos',
      },
    ],
  };
}

describe('medicine-box-review-state', () => {
  it('tracks OCR, user and CIMA sources separately', () => {
    const initial = initReviewStateFromLabel(
      label({ nationalCode: '712729', commercialName: 'OCR', concentration: null }),
    );
    const enriched = applyCimaEnrichmentToReviewState(
      initial,
      label({ nationalCode: '712729' }),
      singleCimaPage(),
    );

    expect(enriched.fields.commercialName).toBe('OCR');
    expect(enriched.fields.concentration).toBe('10 mg');
    expect(enriched.sources.concentration).toBe('cima');
    expect(enriched.sources.commercialName).toBe('ocr');

    const edited = setReviewField(enriched, 'concentration', '12 mg');
    expect(edited.sources.concentration).toBe('user');
  });

  it('drops CIMA fields when the national code changes before a new search', () => {
    const initial = initReviewStateFromLabel(label({ nationalCode: '712729' }));
    const enriched = applyCimaEnrichmentToReviewState(
      initial,
      label({ nationalCode: '712729' }),
      singleCimaPage(),
    );

    const changed = setReviewField(enriched, 'nationalCode', '654321');
    expect(changed.fields.concentration).toBe('');
    expect(changed.sources.concentration).toBe('ocr');
    expect(changed.fields.nationalCode).toBe('654321');
    expect(changed.sources.nationalCode).toBe('user');
  });

  it('does not overwrite user-edited fields with CIMA', () => {
    const initial = initReviewStateFromLabel(label({ nationalCode: '712729', concentration: '' }));
    const userSet = setReviewField(initial, 'concentration', 'custom');
    const enriched = applyCimaEnrichmentToReviewState(
      userSet,
      label({ nationalCode: '712729' }),
      singleCimaPage(),
    );

    expect(enriched.fields.concentration).toBe('custom');
    expect(enriched.sources.concentration).toBe('user');
  });
});