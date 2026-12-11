import { cimaSearchTextMissing } from '../errors/catalog.js';
import type { DomainError } from '../errors/domain-error.js';

export type CimaSearchMode = 'commercial_name' | 'active_ingredient' | 'national_code';

export type CimaMedicineSearchQuery = {
  mode: CimaSearchMode;
  text: string;
  page: number;
};

const DEFAULT_PAGE = 1;

export function buildCimaMedicineSearchQuery(
  mode: CimaSearchMode,
  rawText: string,
  page = DEFAULT_PAGE,
): CimaMedicineSearchQuery | DomainError {
  const text = rawText.trim();
  if (text.length === 0) {
    return cimaSearchTextMissing();
  }
  const safePage = Number.isInteger(page) && page >= 1 ? page : DEFAULT_PAGE;
  return { mode, text, page: safePage };
}