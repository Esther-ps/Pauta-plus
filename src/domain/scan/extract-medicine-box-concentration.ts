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

/** Formato canónico para comparar `500 mg` y `500mg` sin inventar una dosis distinta. */
export function canonicalConcentrationToken(raw: string): string {
  const trimmed = raw.trim().replace(/\s+/g, ' ');
  const compound = trimmed.match(
    /^(\d+(?:[.,]\d+)?)\s*(mg|mcg|µg|ui|iu|g|%)\s*\/\s*(?:(\d+(?:[.,]\d+)?)\s*)?(ml|l|g|dosis)$/iu,
  );
  if (compound) {
    const num1 = compound[1]?.replace(',', '.') ?? '';
    const unit1 = compound[2]?.toLowerCase() ?? '';
    const num2 = compound[3]?.replace(',', '.') ?? '';
    const unit2 = compound[4]?.toLowerCase() ?? '';
    if (num2.length > 0) {
      return `${num1} ${unit1}/${num2} ${unit2}`;
    }
    return `${num1} ${unit1}/${unit2}`;
  }
  const simple = trimmed.match(/^(\d+(?:[.,]\d+)?)\s*(mg|mcg|µg|ui|iu|ml|g|%)$/iu);
  if (simple) {
    return `${simple[1]?.replace(',', '.')} ${simple[2]?.toLowerCase()}`;
  }
  return trimmed;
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
  const unique = [...new Set(matches.map((match) => canonicalConcentrationToken(match)))];
  if (unique.length === 1) {
    const raw = matches[0];
    return raw !== undefined ? canonicalConcentrationToken(raw) : null;
  }
  return null;
}