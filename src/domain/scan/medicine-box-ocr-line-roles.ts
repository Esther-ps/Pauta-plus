/**
 * Clasificación de líneas OCR del envase: producto frente a logística (lote, caducidad, serie).
 */

import {
  concentrationCandidatesOnLine,
  lineLooksLikePackQuantity,
} from './extract-medicine-box-concentration.js';

const CODE_LABEL_ONLY =
  /^(?:c[oó]d(?:igo)?\.?\s*n(?:acional)?|c\.?\s*n\.?|\bcn\b|\bpc\b|\bsn\b|\bntin\b|\bgtin\b|cad(?:ucidad)?|caduc|lote|lot|serie|serial|exp(?:ir)?|fab(?:ricaci[oó]n)?|nsx|mfg)\s*[:.]?\s*$/i;

const LOGISTICS_INLINE =
  /\b(?:lote|lot|cad(?:ucidad)?|caduc|exp(?:ir)?|fab(?:ricaci[oó]n)?|nsx|mfg|barcode|c[oó]d(?:igo)?\s*(?:de\s*)?barras|ean|gtin|\bntin\b|\bpc\b|\bsn\b|serie|serial|c[oó]d(?:igo)?\.?\s*n(?:acional)?|c\.?\s*n\.?|\bcn\b)\b/i;

const ACTIVE_INGREDIENT_HEADER =
  /^(?:principio\s+activo|composici[oó]n|ingredientes?|contiene)\s*:?\s*/i;

const ADMINISTRATIVE_LINE =
  /\b(?:conservar|conservacio|temperatura|fabricado|fabricante|laboratorio|laboratorios|advertencia|prospecto|mantener|refriger|refrigerador|via\s+de\s+administracion|posologia|excipiente|no\s+superar|mantenerse|proteger|manipulacion|leer\s+el|indicaciones|precauciones|interacciones)\b/i;

const COMMERCIAL_SUBTITLE_HINT =
  /\b(?:complejo|multivitamin|suplemento\s+alimenticio|food\s+supplement|fortificado)\b/i;

const UNLABELED_ACTIVE_HINT =
  /\b(?:acido|acético|sulfato|clorhidrato|heptahidrato|monohidrato|trihidrat|dihidrat|folico|ferro|cianocobalamina|colecalciferol)\b/i;

/** Formas ordenadas de mayor a menor para coincidencia por palabra completa. */
export const PHARMACEUTICAL_FORM_WORDS = [
  'comprimido masticable',
  'capsula blanda',
  'cápsula blanda',
  'comprimido',
  'capsulas blandas',
  'capsula',
  'cápsula',
  'capsulas',
  'cápsulas',
  'comprimidos',
  'tableta',
  'sobre',
  'jarabe',
  'solucion oral',
  'solución oral',
  'solucion',
  'solución',
  'crema',
  'gel',
  'gotas',
  'gragea',
  'inhalador',
  'parche',
  'supositorio',
  'pomada',
  'ampolla',
  'vial',
  'unidad',
  'perla',
  'gominola',
] as const;

function escapeRegexLiteral(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function pharmaceuticalFormBoundaryPattern(form: string): RegExp {
  const escaped = escapeRegexLiteral(normalizeOcrLineForMatch(form));
  return new RegExp(`(?:^|[^\\p{L}])${escaped}(?:[^\\p{L}]|$)`, 'iu');
}

export function normalizeOcrLineForMatch(text: string): string {
  return text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
}

export function lineLooksLikeCodeLabelOnly(line: string): boolean {
  return CODE_LABEL_ONLY.test(normalizeOcrLineForMatch(line));
}

export function lineLooksLikeLogisticsLabelOnly(line: string): boolean {
  return lineLooksLikeCodeLabelOnly(line);
}

export function lineInheritsCodeLabel(previousLine: string | null): boolean {
  if (previousLine === null) {
    return false;
  }
  return lineLooksLikeCodeLabelOnly(previousLine);
}

export function lineLooksLikeLogisticsTaggedLine(line: string): boolean {
  const normalized = normalizeOcrLineForMatch(line);
  if (LOGISTICS_INLINE.test(normalized)) {
    return true;
  }
  if (/\d{1,2}\s*[/.-]\s*\d{1,2}\s*[/.-]\s*\d{2,4}/.test(line)) {
    return true;
  }
  return false;
}

export function lineInheritsLogisticsLabel(previousLine: string | null): boolean {
  return lineInheritsCodeLabel(previousLine);
}

export function lineLooksLikeAdministrativeLine(line: string): boolean {
  return ADMINISTRATIVE_LINE.test(normalizeOcrLineForMatch(line));
}

export function lineLooksLikePackCountOnly(line: string): boolean {
  return /^\d+(?:[.,]\d+)?$/.test(line.trim());
}

/** Línea de lote/caducidad/serie o valor en la línea siguiente a una etiqueta. */
export function isLogisticsLine(line: string, previousLine: string | null): boolean {
  if (lineLooksLikeLogisticsTaggedLine(line)) {
    return true;
  }
  if (lineLooksLikeSerialNumberTaggedLine(line)) {
    return true;
  }
  if (lineInheritsCodeLabel(previousLine)) {
    return true;
  }
  return false;
}

export function lineLooksLikeActiveIngredientHeader(line: string): boolean {
  return ACTIVE_INGREDIENT_HEADER.test(normalizeOcrLineForMatch(line));
}

export function lineLooksLikeActiveIngredientUnlabeled(line: string): boolean {
  const normalized = normalizeOcrLineForMatch(line);
  if (COMMERCIAL_SUBTITLE_HINT.test(normalized)) {
    return false;
  }
  if (UNLABELED_ACTIVE_HINT.test(normalized)) {
    return true;
  }
  if (/\b(?:heptahidrato|monohidrato|trihidrat|clorhidrato)\b/.test(normalized)) {
    return true;
  }
  return false;
}

export function lineLooksLikeProductCodeLabelOnly(line: string): boolean {
  return /^(?:pc)\s*[:.]?\s*$/i.test(normalizeOcrLineForMatch(line));
}

export function lineLooksLikeSerialNumberLabelOnly(line: string): boolean {
  return /^(?:sn|serie|serial)\s*[:.]?\s*$/i.test(normalizeOcrLineForMatch(line));
}

/**
 * Serie en la misma línea: SN, SN:, SN. o SN[:.]valor sin espacio (p. ej. SN:123ABC).
 */
export function lineLooksLikeSerialNumberTaggedLine(line: string): boolean {
  const normalized = normalizeOcrLineForMatch(line.trim());
  if (/\b(?:pc|gtin|ntin)\b/.test(normalized)) {
    return false;
  }
  if (lineLooksLikeSerialNumberLabelOnly(line)) {
    return true;
  }
  if (/^sn[:.]\S/.test(normalized)) {
    return true;
  }
  if (/^sn(?:\s+|\s*[:.])(?!\s*$).+/.test(normalized)) {
    return true;
  }
  return /^serie\s*[:.]?\s+\S|^serial\s*[:.]?\s+\S/.test(normalized);
}

/** Etiquetas PC y SN en las dos líneas inmediatamente anteriores a `index`. */
export function lineIsConsecutivePcSnBeforeIndex(lines: readonly string[], index: number): boolean {
  if (index < 2) {
    return false;
  }
  return (
    lineLooksLikeProductCodeLabelOnly(lines[index - 2] ?? '') &&
    lineLooksLikeSerialNumberLabelOnly(lines[index - 1] ?? '')
  );
}

export function lineInheritsSerialNumberLabel(previousLine: string | null): boolean {
  if (previousLine === null) {
    return false;
  }
  return lineLooksLikeSerialNumberLabelOnly(previousLine);
}

export function lineLooksLikeSupplementCommercialLine(line: string): boolean {
  const normalized = normalizeOcrLineForMatch(line.trim());
  if (/\b(?:complemento|suplemento)\s+alimenticio\b/.test(normalized)) {
    return true;
  }
  if (/^omega\s*\d{1,2}$/.test(normalized)) {
    return true;
  }
  return /^vitamina?\s+(?:\d{1,2}|b\s*\d{1,2}|b\d{1,2}|d\s*\d{1,2}|d\d{1,2}|k\s*\d{1,2}|k\d{1,2})$/.test(
    normalized,
  );
}

/** Valor alfanumérico tras PC/SN/GTIN o en la misma línea: no es nombre comercial. */
export function lineLooksLikeAlphanumericIdentifierValue(
  line: string,
  previousLine: string | null,
): boolean {
  if (lineInheritsSerialNumberLabel(previousLine) || lineInheritsCodeLabel(previousLine)) {
    return true;
  }
  const trimmed = line.trim();
  if (lineLooksLikeSupplementCommercialLine(trimmed)) {
    return false;
  }
  if (/^(?:pc|gtin|ntin|cn)\s+\S/i.test(trimmed)) {
    return true;
  }
  if (lineLooksLikeSerialNumberTaggedLine(trimmed)) {
    return true;
  }
  const doses = concentrationCandidatesOnLine(trimmed);
  if (doses.length === 1) {
    const withoutDose = trimmed.replace(doses[0] ?? '', '').trim();
    if (withoutDose.length >= 3 && /\p{L}/u.test(withoutDose)) {
      return false;
    }
  }
  const compact = trimmed.replace(/\s/g, '');
  if (compact.length < 6) {
    return false;
  }
  if (!/^[A-Z0-9][A-Z0-9\-]*$/i.test(compact)) {
    return false;
  }
  if (!/\d/.test(compact)) {
    return false;
  }
  if (/^\d{6,}$/.test(compact)) {
    return true;
  }
  return /[A-Za-z]/.test(compact) && /\d/.test(compact);
}

const COMMERCIAL_MARKETING_INN_NOISE =
  /\b(?:stock|plus|complex|forte|max|rapid|direct|duo|k\s+plus|vitamin)\b/i;

const COMMERCIAL_PHRASE_NOT_ACTIVE =
  /\bcomplemento\s+alimenticio\b|(?:alimento|producto)\s+fortificado\b/i;

export function lineLooksLikeCommercialPhraseNotActive(line: string): boolean {
  return COMMERCIAL_PHRASE_NOT_ACTIVE.test(normalizeOcrLineForMatch(line));
}

const CHEMICAL_INN_EVIDENCE =
  /(?:succinilat|hidrato|clorhidrato|monohidrato|heptahidrato|trihidrat|dihidrat|acetato|sulfato|cloruro|fosfato|citrat|lactat|glucos|polipeptid|protein|peptid)/i;

/** INN impreso en mayúsculas (p. ej. «HIERRO PROTEINSUCCINILATO») sin etiqueta de composición. */
export function lineLooksLikeConfidentUnlabeledActive(line: string): boolean {
  const trimmed = line.trim();
  if (trimmed.length < 12) {
    return false;
  }
  if (lineLooksLikeFormOnlyPresentation(line)) {
    return false;
  }
  if (lineLooksLikeAdministrativeLine(line)) {
    return false;
  }
  if (lineLooksLikeActiveIngredientHeader(line)) {
    return false;
  }
  const normalized = normalizeOcrLineForMatch(trimmed);
  if (COMMERCIAL_MARKETING_INN_NOISE.test(normalized)) {
    return false;
  }
  if (COMMERCIAL_PHRASE_NOT_ACTIVE.test(normalized)) {
    return false;
  }
  if (lineLooksLikeSupplementCommercialLine(trimmed)) {
    return false;
  }
  if (!CHEMICAL_INN_EVIDENCE.test(normalized)) {
    return false;
  }
  const doses = concentrationCandidatesOnLine(line);
  if (doses.length === 1 && line.replace(doses[0] ?? '', '').trim() === '') {
    return false;
  }
  if (!/^[\p{L}\s\-]+$/u.test(trimmed)) {
    return false;
  }
  const words = trimmed.split(/\s+/).filter((word) => word.replace(/[^\p{L}]/gu, '').length > 1);
  if (words.length < 2) {
    return false;
  }
  const allUpperWords = words.every((word) => {
    const letters = [...word.replace(/[^\p{L}]/gu, '')];
    return letters.length > 0 && letters.every((char) => char === char.toUpperCase());
  });
  if (!allUpperWords) {
    return false;
  }
  const letterLengths = words.map((word) => word.replace(/[^\p{L}]/gu, '').length);
  const totalLetters = letterLengths.reduce((sum, len) => sum + len, 0);
  const longestWord = Math.max(...letterLengths);
  return totalLetters >= 18 && longestWord >= 10;
}

export function lineLooksLikeInnStrengthLine(line: string): boolean {
  const doses = concentrationCandidatesOnLine(line);
  if (doses.length === 0) {
    return false;
  }
  const dose = doses[0] ?? '';
  const rest = line.replace(dose, '').trim();
  if (rest.length === 0) {
    return false;
  }
  return /^[\p{L}][\p{L}\s\-+]{1,48}$/u.test(rest);
}

export function lineLooksLikeCommercialSubtitle(
  firstLine: string,
  secondLine: string,
  options?: { requireHint?: boolean },
): boolean {
  if (lineLooksLikeAdministrativeLine(secondLine)) {
    return false;
  }
  if (lineLooksLikeCommercialPhraseNotActive(secondLine)) {
    return false;
  }
  if (lineLooksLikeActiveIngredientUnlabeled(secondLine)) {
    return false;
  }
  if (concentrationCandidatesOnLine(secondLine).length > 0) {
    return false;
  }
  if (lineLooksLikeInnStrengthLine(secondLine)) {
    return false;
  }
  if (lineLooksLikePackQuantity(secondLine) || lineLooksLikeFormOnlyPresentation(secondLine)) {
    return false;
  }
  if (lineLooksLikeActiveIngredientHeader(secondLine)) {
    return false;
  }
  const second = normalizeOcrLineForMatch(secondLine);
  if (COMMERCIAL_SUBTITLE_HINT.test(second)) {
    return true;
  }
  if (options?.requireHint === true) {
    return false;
  }
  if (secondLine.length > 52) {
    return false;
  }
  const first = normalizeOcrLineForMatch(firstLine);
  if (/^[a-z0-9\s\-+]+$/i.test(firstLine) && first !== second && !UNLABELED_ACTIVE_HINT.test(second)) {
    return true;
  }
  return false;
}

export function lineContainsPharmaceuticalForm(line: string): boolean {
  const normalized = normalizeOcrLineForMatch(line);
  for (const form of PHARMACEUTICAL_FORM_WORDS) {
    if (pharmaceuticalFormBoundaryPattern(form).test(normalized)) {
      return true;
    }
  }
  return false;
}

/** Forma sin cantidad de envase al inicio (p. ej. «Cápsulas blandas»). */
export function lineLooksLikeFormOnlyPresentation(line: string): boolean {
  if (lineLooksLikePackQuantity(line)) {
    return false;
  }
  if (lineLooksLikePackCountOnly(line)) {
    return false;
  }
  if (!lineContainsPharmaceuticalForm(line)) {
    return false;
  }
  const normalized = normalizeOcrLineForMatch(line);
  if (/^\d+(?:[.,]\d+)?\s/.test(normalized)) {
    return false;
  }
  return true;
}

export function logisticsLineIndices(lines: readonly string[]): ReadonlySet<number> {
  const indices = new Set<number>();
  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index] ?? '';
    const previousLine = index > 0 ? lines[index - 1] : null;
    if (isLogisticsLine(line, previousLine ?? null)) {
      indices.add(index);
    }
    if (lineLooksLikeAdministrativeLine(line)) {
      indices.add(index);
    }
  }
  return indices;
}