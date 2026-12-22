import type { MedicineBoxLabel } from '../../domain/scan/medicine-box-label.js';
import { enrichLabelFromCimaPage } from './enrich-label-from-cima-page.js';

export type MedicineBoxReviewFieldMap = {
  commercialName: string;
  activeIngredient: string;
  concentration: string;
  presentation: string;
  nationalCode: string;
};

export type ReviewFieldKey = keyof MedicineBoxReviewFieldMap;

export type ReviewFieldSource = 'ocr' | 'user' | 'cima';

export type MedicineBoxReviewState = {
  fields: MedicineBoxReviewFieldMap;
  ocrSnapshot: MedicineBoxReviewFieldMap;
  sources: Record<ReviewFieldKey, ReviewFieldSource>;
};

export const REVIEW_FIELD_KEYS: ReviewFieldKey[] = [
  'commercialName',
  'activeIngredient',
  'concentration',
  'presentation',
  'nationalCode',
];

function fieldsFromLabel(label: MedicineBoxLabel | null): MedicineBoxReviewFieldMap {
  return {
    commercialName: label?.commercialName?.trim() ?? '',
    activeIngredient: label?.activeIngredient?.trim() ?? '',
    concentration: label?.concentration?.trim() ?? '',
    presentation: label?.presentation?.trim() ?? '',
    nationalCode: label?.nationalCode?.trim() ?? '',
  };
}

function emptySources(): Record<ReviewFieldKey, ReviewFieldSource> {
  return {
    commercialName: 'ocr',
    activeIngredient: 'ocr',
    concentration: 'ocr',
    presentation: 'ocr',
    nationalCode: 'ocr',
  };
}

export function initReviewStateFromLabel(label: MedicineBoxLabel | null): MedicineBoxReviewState {
  const fields = fieldsFromLabel(label);
  return {
    fields,
    ocrSnapshot: { ...fields },
    sources: emptySources(),
  };
}

function revertCimaDerivedFields(state: MedicineBoxReviewState): MedicineBoxReviewState {
  const fields = { ...state.fields };
  const sources = { ...state.sources };
  for (const key of REVIEW_FIELD_KEYS) {
    if (sources[key] !== 'cima') {
      continue;
    }
    fields[key] = state.ocrSnapshot[key];
    sources[key] = 'ocr';
  }
  return { ...state, fields, sources };
}

export function setReviewField(
  state: MedicineBoxReviewState,
  field: ReviewFieldKey,
  value: string,
): MedicineBoxReviewState {
  const nationalCodeChanged =
    field === 'nationalCode' && value.trim() !== state.fields.nationalCode.trim();

  let base = state;
  if (nationalCodeChanged) {
    base = revertCimaDerivedFields(state);
  }

  return {
    ...base,
    fields: { ...base.fields, [field]: value },
    sources: { ...base.sources, [field]: 'user' },
  };
}

export function applyCimaEnrichmentToReviewState(
  state: MedicineBoxReviewState,
  label: MedicineBoxLabel,
  page: Parameters<typeof enrichLabelFromCimaPage>[1],
): MedicineBoxReviewState {
  const enriched = enrichLabelFromCimaPage(label, page);
  const enrichedFields = fieldsFromLabel(enriched);
  const fields = { ...state.fields };
  const sources = { ...state.sources };

  for (const key of REVIEW_FIELD_KEYS) {
    if (sources[key] === 'user') {
      continue;
    }
    if (fields[key].trim().length > 0) {
      continue;
    }
    const candidate = enrichedFields[key].trim();
    if (candidate.length === 0) {
      continue;
    }
    fields[key] = enrichedFields[key];
    sources[key] = 'cima';
  }

  return { ...state, fields, sources };
}