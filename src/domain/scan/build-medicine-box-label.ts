import type { DomainError } from '../errors/domain-error.js';
import { scanTextMissing } from '../errors/catalog.js';
import type { MedicineBoxLabel } from './medicine-box-label.js';
import { normalizeMedicineBoxOcrText } from './medicine-box-ocr-guardrails.js';

const NATIONAL_CODE_PATTERN = /(?<!\d)\d{6}(?!\d)/g;
/** CN, C.N., Código nacional y variantes seguidas del valor impreso en el envase. */
const NATIONAL_CODE_LABELED_VALUE =
  /(?:c[oó]d(?:igo)?\.?\s*n(?:acional)?|c\.?\s*n\.?|\bcn\b)\s*[:.]?\s*([\d][\d\s.\-/]{3,14}\d)/i;
const CONCENTRATION_PATTERN = /\d+(?:[.,]\d+)?\s*(?:mg|mcg|µg|ui|ml|g)\b/gi;
const ACTIVE_INGREDIENT_LINE = /^(principio\s+activo|composici[oó]n)\s*:?\s*(.*)$/i;

const PRESENTATION_FORMS = [
  'comprimido',
  'capsula',
  'sobre',
  'jarabe',
  'solucion',
  'crema',
  'gel',
  'gotas',
  'inhalador',
  'parche',
  'supositorio',
  'pomada',
] as const;

function normalizeForMatch(text: string): string {
  return text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
}

function splitLines(rawText: string): string[] {
  return rawText
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0);
}

function nationalCodeDigitsFromPrintedValue(raw: string): string | null {
  const digits = raw.replace(/\D/g, '');
  if (digits.length === 6) {
    return digits;
  }
  if (digits.length === 7) {
    return digits.slice(0, 6);
  }
  return null;
}

function nationalCodesFromLabeledLines(lines: readonly string[]): string[] {
  const found: string[] = [];
  for (const line of lines) {
    const match = line.match(NATIONAL_CODE_LABELED_VALUE);
    if (!match) {
      continue;
    }
    const normalized = nationalCodeDigitsFromPrintedValue(match[1] ?? '');
    if (normalized !== null) {
      found.push(normalized);
    }
  }
  return found;
}

function uniqueNationalCode(text: string): string | null {
  const matches = [...text.matchAll(NATIONAL_CODE_PATTERN)].map((match) => match[0]);
  if (matches.length !== 1) {
    return null;
  }
  return matches[0] ?? null;
}

function resolveNationalCode(text: string, lines: readonly string[]): string | null {
  const labeled = [...new Set(nationalCodesFromLabeledLines(lines))];
  if (labeled.length === 1) {
    return labeled[0] ?? null;
  }
  if (labeled.length > 1) {
    return null;
  }
  return uniqueNationalCode(text);
}

function uniqueConcentration(text: string): string | null {
  const matches = [...text.matchAll(CONCENTRATION_PATTERN)].map((match) => match[0].trim());
  if (matches.length !== 1) {
    return null;
  }
  return matches[0] ?? null;
}

function linesWithPresentationForm(lines: readonly string[]): string[] {
  return lines.filter((line) => {
    const normalized = normalizeForMatch(line);
    return PRESENTATION_FORMS.some((form) => normalized.includes(form));
  });
}

function linesWithActiveIngredient(lines: readonly string[]): Array<{ line: string; value: string }> {
  const found: Array<{ line: string; value: string }> = [];
  for (const line of lines) {
    const match = line.match(ACTIVE_INGREDIENT_LINE);
    if (!match) {
      continue;
    }
    const value = match[2]?.trim() ?? '';
    if (value.length === 0) {
      continue;
    }
    found.push({ line, value });
  }
  return found;
}

function lineHasLetter(line: string): boolean {
  return /\p{L}/u.test(line);
}

function isOnlyNationalCodeLine(line: string, nationalCode: string | null): boolean {
  if (nationalCode === null) {
    return false;
  }
  return line.trim() === nationalCode;
}

function isOnlyConcentrationLine(line: string, concentration: string | null): boolean {
  if (concentration === null) {
    return false;
  }
  return line.trim() === concentration.trim();
}

function uniqueCommercialName(
  lines: readonly string[],
  excludedLines: ReadonlySet<string>,
  nationalCode: string | null,
  concentration: string | null,
): string | null {
  const candidates = lines.filter((line) => {
    if (excludedLines.has(line)) {
      return false;
    }
    if (!lineHasLetter(line)) {
      return false;
    }
    if (isOnlyNationalCodeLine(line, nationalCode)) {
      return false;
    }
    if (isOnlyConcentrationLine(line, concentration)) {
      return false;
    }
    return true;
  });
  if (candidates.length !== 1) {
    return null;
  }
  return candidates[0] ?? null;
}

export function buildMedicineBoxLabel(rawText: string): MedicineBoxLabel | DomainError {
  const lines = splitLines(normalizeMedicineBoxOcrText(rawText));
  if (lines.length === 0) {
    return scanTextMissing();
  }

  const joined = lines.join('\n');
  const nationalCode = resolveNationalCode(joined, lines);
  const concentration = uniqueConcentration(joined);

  const presentationLines = linesWithPresentationForm(lines);
  const presentation = presentationLines.length === 1 ? (presentationLines[0] ?? null) : null;

  const activeLines = linesWithActiveIngredient(lines);
  const activeIngredient =
    activeLines.length === 1 ? (activeLines[0]?.value ?? null) : null;

  const excluded = new Set<string>();
  if (presentation !== null) {
    excluded.add(presentation);
  }
  for (const entry of activeLines) {
    excluded.add(entry.line);
  }

  const commercialName = uniqueCommercialName(lines, excluded, nationalCode, concentration);

  return {
    lines,
    commercialName,
    activeIngredient,
    concentration,
    presentation,
    nationalCode,
  };
}