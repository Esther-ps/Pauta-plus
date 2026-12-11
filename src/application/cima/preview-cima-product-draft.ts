import type { CimaMedicineDetail } from '../../domain/cima/cima-medicine-detail.js';
import {
  mapCimaDetailToProductDraft,
  type CimaProductDraft,
} from '../../domain/cima/map-cima-detail-to-product-draft.js';

export type { CimaMedicineDetail } from '../../domain/cima/cima-medicine-detail.js';
export type {
  CimaMedicineSummary,
  CimaMedicineSummaryPage,
} from '../../domain/cima/cima-medicine-summary.js';
export type { CimaSearchMode } from '../../domain/cima/cima-medicine-search.js';

export type CimaProductDraftPreview = Pick<
  CimaProductDraft,
  'name' | 'presentation' | 'concentration' | 'notes' | 'cimaNregistro'
>;

export function previewCimaProductDraft(
  detail: CimaMedicineDetail,
  presentationNationalCode?: string,
): CimaProductDraftPreview {
  const draft = mapCimaDetailToProductDraft(detail, presentationNationalCode);
  return {
    name: draft.name,
    presentation: draft.presentation,
    concentration: draft.concentration,
    notes: draft.notes,
    cimaNregistro: draft.cimaNregistro,
  };
}

export function marketedCimaPresentations(detail: CimaMedicineDetail) {
  return detail.presentations.filter((row) => row.marketed);
}