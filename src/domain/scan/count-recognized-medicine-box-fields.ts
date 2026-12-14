import type { MedicineBoxLabel } from './medicine-box-label.js';

const DRAFT_FIELD_KEYS = [
  'commercialName',
  'activeIngredient',
  'concentration',
  'presentation',
  'nationalCode',
] as const satisfies readonly (keyof MedicineBoxLabel)[] & { readonly length: 5 };

export const MEDICINE_BOX_DRAFT_FIELD_COUNT = DRAFT_FIELD_KEYS.length;

function fieldHasText(value: string | null): boolean {
  return value !== null && value.trim().length > 0;
}

export function countRecognizedMedicineBoxFields(label: MedicineBoxLabel): number {
  let recognized = 0;
  for (const key of DRAFT_FIELD_KEYS) {
    if (fieldHasText(label[key])) {
      recognized += 1;
    }
  }
  return recognized;
}

export function fieldFillRate(recognizedFieldCount: number): number {
  return recognizedFieldCount / MEDICINE_BOX_DRAFT_FIELD_COUNT;
}
