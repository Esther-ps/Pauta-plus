/**
 * Clasificación de líneas OCR del envase: producto frente a logística (lote, caducidad, serie).
 */

import { lineLooksLikePackQuantity } from './extract-medicine-box-concentration.js';

const LOGISTICS_LABEL_ONLY =
  /^(?:lote|lot|cad(?:ucidad)?|caduc|exp(?:ir)?|fab(?:ricaci[oó]n)?|serie|serial|n[\s/]?s\.?|nsx|mfg)\s*[:.]?\s*$/i;

const LOGISTICS_INLINE =
  /\b(?:lote|lot|cad(?:ucidad)?|caduc|exp(?:ir)?|fab(?:ricaci[oó]n)?|nsx|mfg|barcode|c[oó]d(?:igo)?\s*(?:de\s*)?barras|ean|gtin|n[\s/]?s\.?|serie|serial)\b/i;

const ACTIVE_INGREDIENT_HEADER =
  /^(?:principio\s+activo|composici[oó]n|ingredientes?|contiene)\s*:?\s*/i;

export const PHARMACEUTICAL_FORM_WORDS = [
  'comprimido',
  'capsula',
  'cápsula',
  'tableta',
  'sobre',
  'jarabe',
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
  'comprimido masticable',
  'capsula blanda',
  'cápsula blanda',
] as const;

export function normalizeOcrLineForMatch(text: string): string {
  return text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
}

export function lineLooksLikeLogisticsLabelOnly(line: string): boolean {
  return LOGISTICS_LABEL_ONLY.test(normalizeOcrLineForMatch(line));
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
  if (previousLine === null) {
    return false;
  }
  return lineLooksLikeLogisticsLabelOnly(previousLine);
}

/** Línea de lote/caducidad/serie o valor en la línea siguiente a una etiqueta logística. */
export function isLogisticsLine(line: string, previousLine: string | null): boolean {
  if (lineLooksLikeLogisticsTaggedLine(line)) {
    return true;
  }
  if (lineInheritsLogisticsLabel(previousLine)) {
    return true;
  }
  return false;
}

export function lineLooksLikeActiveIngredientHeader(line: string): boolean {
  return ACTIVE_INGREDIENT_HEADER.test(normalizeOcrLineForMatch(line));
}

export function lineContainsPharmaceuticalForm(line: string): boolean {
  const normalized = normalizeOcrLineForMatch(line);
  return PHARMACEUTICAL_FORM_WORDS.some((form) => normalized.includes(form));
}

/** Forma sin cantidad de envase al inicio (p. ej. «Cápsulas blandas»). */
export function lineLooksLikeFormOnlyPresentation(line: string): boolean {
  if (lineLooksLikePackQuantity(line)) {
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
  }
  return indices;
}