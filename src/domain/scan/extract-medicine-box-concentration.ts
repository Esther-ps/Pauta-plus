/**
 * Concentración farmacéutica (mg, mg/ml, …), no cantidad del envase (comprimidos, gotas).
 */

const UNIT_SUFFIX = '(?![\\p{L}])';
const CONCENTRATION_NUMBER = '\\d+(?:[.,]\\d+)?';
const NUMERATOR_UNIT = '(?:mg|mcg|µg|ui|iu|g|%)';
const DENOMINATOR_UNIT = '(?:ml|l|g|dosis)';
/** p. ej. 5 mg/ml, 5 mg/g, 100 mg/5 ml (denominador con o sin cifra). */
const COMPOUND_CONCENTRATION_PATTERN = new RegExp(
  `${CONCENTRATION_NUMBER}\\s*${NUMERATOR_UNIT}${UNIT_SUFFIX}\\s*/\\s*(?:${CONCENTRATION_NUMBER}\\s*)?${DENOMINATOR_UNIT}${UNIT_SUFFIX}`,
  'giu',
);
const SIMPLE_CONCENTRATION_PATTERN = new RegExp(
  `\\d+(?:[.,]\\d+)?\\s*(?:mg|mcg|µg|ui|iu|ml|g|%)${UNIT_SUFFIX}`,
  'giu',
);

const PACK_QUANTITY_LINE =
  /^(?:envase\s+de\s+)?\d+(?:[.,]\d+)?\s+(?:comprimidos?|capsulas?|cápsulas?|gotas|grageas|sobres|unidades?|tabletas?|ampollas?|viales?|inhalaciones?|parches?|supositorios?|perlas?|gominolas?)\b/iu;

function normalizeForMatch(text: string): string {
  return text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
}

export function lineLooksLikePackQuantity(line: string): boolean {
  return PACK_QUANTITY_LINE.test(normalizeForMatch(line));
}

function matchesOnLine(line: string, pattern: RegExp): string[] {
  const cloned = new RegExp(pattern.source, pattern.flags);
  return [...line.matchAll(cloned)].map((match) => match[0].trim());
}

export function concentrationCandidatesOnLine(line: string): string[] {
  if (lineLooksLikePackQuantity(line)) {
    return [];
  }
  const compound = matchesOnLine(line, COMPOUND_CONCENTRATION_PATTERN);
  if (compound.length > 0) {
    return compound;
  }
  return matchesOnLine(line, SIMPLE_CONCENTRATION_PATTERN);
}

export function resolveMedicineBoxConcentration(lines: readonly string[]): string | null {
  const matches: string[] = [];
  for (const line of lines) {
    matches.push(...concentrationCandidatesOnLine(line));
  }
  const unique = [...new Set(matches)];
  if (unique.length === 1) {
    return unique[0] ?? null;
  }
  return null;
}