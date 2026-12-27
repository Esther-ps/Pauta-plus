import type { MedicineBoxLabel } from '../../domain/scan/medicine-box-label.js';

export type { MedicineBoxLabel };

export type MedicineBoxProductDraft = Readonly<{
  name: string;
  productType: 'medication';
  presentation: string;
  concentration: string | null;
  notes: string | null;
}>;

function trimmedOrEmpty(value: string | null): string {
  return value?.trim() ?? '';
}

export function medicineBoxLabelFromFields(fields: {
  commercialName: string;
  activeIngredient: string;
  concentration: string;
  presentation: string;
  nationalCode: string;
  lines: readonly string[];
}): MedicineBoxLabel {
  return {
    lines: fields.lines,
    commercialName: trimmedOrEmpty(fields.commercialName) || null,
    activeIngredient: trimmedOrEmpty(fields.activeIngredient) || null,
    concentration: trimmedOrEmpty(fields.concentration) || null,
    presentation: trimmedOrEmpty(fields.presentation) || null,
    nationalCode: trimmedOrEmpty(fields.nationalCode) || null,
  };
}

function manualRegisterNotes(label: MedicineBoxLabel): string | null {
  const parts: string[] = [];
  const activeIngredient = trimmedOrEmpty(label.activeIngredient);
  const nationalCode = trimmedOrEmpty(label.nationalCode);
  if (activeIngredient) {
    parts.push(activeIngredient);
  }
  if (nationalCode) {
    parts.push(nationalCode);
  }
  return parts.length === 0 ? null : parts.join(' · ');
}

export function productDraftFromMedicineBoxLabel(
  label: MedicineBoxLabel,
  options?: { nationalCodeResolutionRequired?: boolean },
): MedicineBoxProductDraft {
  const source =
    options?.nationalCodeResolutionRequired === true ? { ...label, nationalCode: null } : label;
  return {
    name: trimmedOrEmpty(source.commercialName),
    productType: 'medication',
    presentation: trimmedOrEmpty(source.presentation),
    concentration: trimmedOrEmpty(source.concentration) || null,
    notes: manualRegisterNotes(source),
  };
}