import { buildCimaMedicineSearchQuery, type CimaMedicineSearchQuery } from '../cima/cima-medicine-search.js';
import type { DomainError } from '../errors/domain-error.js';
import { cimaSearchTextMissing } from '../errors/catalog.js';
import type { MedicineBoxLabel } from './medicine-box-label.js';

const SIX_DIGIT_CODE = /^\d{6}$/;

function revisedNationalCode(label: MedicineBoxLabel): string | null {
  const code = label.nationalCode?.trim() ?? '';
  if (!SIX_DIGIT_CODE.test(code)) {
    return null;
  }
  return code;
}

function revisedCommercialName(label: MedicineBoxLabel): string | null {
  const name = label.commercialName?.trim() ?? '';
  return name.length > 0 ? name : null;
}

function revisedActiveIngredient(label: MedicineBoxLabel): string | null {
  const ingredient = label.activeIngredient?.trim() ?? '';
  return ingredient.length > 0 ? ingredient : null;
}

export function buildCimaSearchFromLabel(
  label: MedicineBoxLabel,
  page = 1,
): CimaMedicineSearchQuery | DomainError {
  const nationalCode = revisedNationalCode(label);
  if (nationalCode !== null) {
    return buildCimaMedicineSearchQuery('national_code', nationalCode, page);
  }

  const commercialName = revisedCommercialName(label);
  if (commercialName !== null) {
    return buildCimaMedicineSearchQuery('commercial_name', commercialName, page);
  }

  const activeIngredient = revisedActiveIngredient(label);
  if (activeIngredient !== null) {
    return buildCimaMedicineSearchQuery('active_ingredient', activeIngredient, page);
  }

  return cimaSearchTextMissing();
}