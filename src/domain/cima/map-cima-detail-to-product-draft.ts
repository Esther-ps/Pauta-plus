import type { ProductFieldInput } from '../products/product.js';
import type { CimaActiveIngredient, CimaMedicineDetail, CimaPresentation } from './cima-medicine-detail.js';

export type CimaProductDraft = ProductFieldInput & {
  productType: 'medication';
  cimaNregistro: string;
};

function marketedPresentations(presentations: CimaPresentation[]): CimaPresentation[] {
  return presentations.filter((row) => row.marketed);
}

function resolvePresentation(
  detail: CimaMedicineDetail,
  presentationNationalCode?: string,
): string {
  const presentations = detail.presentations;
  if (presentationNationalCode) {
    const chosen = presentations.find((row) => row.nationalCode === presentationNationalCode);
    if (chosen) {
      return chosen.name.trim();
    }
  }

  const marketed = marketedPresentations(presentations);
  if (marketed.length === 1) {
    return marketed[0].name.trim();
  }

  const simplified = detail.simplifiedPharmaceuticalForm?.trim();
  if (simplified && simplified.length > 0) {
    return simplified;
  }

  const form = detail.pharmaceuticalForm?.trim();
  if (form && form.length > 0) {
    return form;
  }

  if (marketed.length > 0) {
    return marketed[0].name.trim();
  }

  return detail.commercialName.trim();
}

function formatActiveIngredients(ingredients: CimaActiveIngredient[]): string | null {
  if (ingredients.length === 0) {
    return null;
  }
  const parts = ingredients.map((row) => {
    const amount = row.amount?.trim();
    const unit = row.unit?.trim();
    if (amount && unit) {
      return `${row.name.trim()} ${amount} ${unit}`;
    }
    return row.name.trim();
  });
  return parts.join(', ');
}

function resolveConcentration(detail: CimaMedicineDetail): string | null {
  const dose = detail.dose?.trim();
  if (dose && dose.length > 0) {
    return dose;
  }
  const fromText = detail.activeIngredientsText?.trim();
  if (fromText && fromText.length > 0) {
    return fromText;
  }
  return formatActiveIngredients(detail.activeIngredients);
}

function buildNotes(detail: CimaMedicineDetail): string | null {
  const bits = [`CIMA nregistro: ${detail.nregistro}`];
  const lab = detail.holderLaboratory?.trim();
  if (lab) {
    bits.push(`Titular: ${lab}`);
  }
  const prescription = detail.prescriptionConditions?.trim();
  if (prescription) {
    bits.push(`Prescripción: ${prescription}`);
  }
  return bits.join(' · ');
}

export function mapCimaDetailToProductDraft(
  detail: CimaMedicineDetail,
  presentationNationalCode?: string,
): CimaProductDraft {
  return {
    productType: 'medication',
    name: detail.commercialName.trim(),
    presentation: resolvePresentation(detail, presentationNationalCode),
    concentration: resolveConcentration(detail),
    notes: buildNotes(detail),
    cimaNregistro: detail.nregistro,
  };
}