import type { CimaMedicineSummaryPage } from '../../domain/cima/cima-medicine-summary.js';
import { buildCimaSearchFromLabel } from '../../domain/scan/build-cima-search-from-label.js';
import type { MedicineBoxLabel } from '../../domain/scan/medicine-box-label.js';

function pickText(current: string | null, fromCima: string | null): string | null {
  const trimmed = current?.trim() ?? '';
  if (trimmed.length > 0) {
    return trimmed;
  }
  const candidate = fromCima?.trim() ?? '';
  return candidate.length > 0 ? candidate : null;
}

/**
 * Rellena campos vacíos del borrador desde un único resultado CIMA cuando la
 * búsqueda fue por código nacional. No sobrescribe OCR ni elige el medicamento.
 */
export function enrichLabelFromCimaPage(
  label: MedicineBoxLabel,
  page: CimaMedicineSummaryPage,
): MedicineBoxLabel {
  const query = buildCimaSearchFromLabel(label);
  if ('kind' in query && 'code' in query) {
    return label;
  }
  if (query.mode !== 'national_code' || page.totalRows !== 1 || page.items.length !== 1) {
    return label;
  }

  const item = page.items[0];
  return {
    ...label,
    commercialName: pickText(label.commercialName, item.commercialName),
    concentration: pickText(label.concentration, item.dose),
    presentation: pickText(label.presentation, item.presentationHint),
  };
}