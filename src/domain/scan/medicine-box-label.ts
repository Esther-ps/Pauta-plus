export type MedicineBoxLabel = Readonly<{
  lines: readonly string[];
  commercialName: string | null;
  activeIngredient: string | null;
  concentration: string | null;
  presentation: string | null;
  nationalCode: string | null;
}>;

export function emptyMedicineBoxLabel(): MedicineBoxLabel {
  return {
    lines: [],
    commercialName: null,
    activeIngredient: null,
    concentration: null,
    presentation: null,
    nationalCode: null,
  };
}