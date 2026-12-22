import type { DomainError } from '../errors/domain-error.js';
import { scanTextMissing } from '../errors/catalog.js';
import type { MedicineBoxLabel } from './medicine-box-label.js';
import { normalizeMedicineBoxOcrText } from './medicine-box-ocr-guardrails.js';

const NATIONAL_CODE_PATTERN = /(?<!\d)\d{6}(?!\d)/g;
/** CN, C.N., Código nacional y variantes seguidas del valor impreso en el envase (global por línea). */
const NATIONAL_CODE_LABELED_VALUE_G =
  /(?:c[oó]d(?:igo)?\.?\s*n(?:acional)?|c\.?\s*n\.?|\bcn\b)\s*[:.]?\s*([\d\s.\-/]{1,16})/gi;
/** Líneas de lote, caducidad u otros identificadores: no usar sus dígitos como CN sin etiqueta. */
const NON_NATIONAL_CODE_CONTEXT =
  /\b(?:lote|lot|cad(?:ucidad)?|caduc|exp(?:ir)?|fab(?:ricaci[oó]n)?|nsx|mfg|barcode|c[oó]d(?:igo)?\s*(?:de\s*)?barras|ean|gtin)\b/i;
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

type LabeledNationalCodeScan = {
  completeCodes: string[];
  hadIncompleteLabeledValue: boolean;
};

function scanLabeledNationalCodes(lines: readonly string[]): LabeledNationalCodeScan {
  const completeCodes: string[] = [];
  let hadIncompleteLabeledValue = false;

  for (const line of lines) {
    const pattern = new RegExp(NATIONAL_CODE_LABELED_VALUE_G.source, NATIONAL_CODE_LABELED_VALUE_G.flags);
    for (const match of line.matchAll(pattern)) {
      const fragment = (match[1] ?? '').trim();
      if (fragment.length === 0 || !/\d/.test(fragment)) {
        hadIncompleteLabeledValue = true;
        continue;
      }
      const normalized = nationalCodeDigitsFromPrintedValue(fragment);
      if (normalized !== null) {
        completeCodes.push(normalized);
      } else {
        hadIncompleteLabeledValue = true;
      }
    }
  }

  return { completeCodes, hadIncompleteLabeledValue };
}

function lineLooksLikeNonNationalCodeContext(line: string): boolean {
  const normalized = normalizeForMatch(line);
  if (NON_NATIONAL_CODE_CONTEXT.test(normalized)) {
    return true;
  }
  if (/\d{1,2}\s*[/.-]\s*\d{1,2}\s*[/.-]\s*\d{2,4}/.test(line)) {
    return true;
  }
  return false;
}

function sixDigitCodesOnLine(line: string): string[] {
  return [...line.matchAll(NATIONAL_CODE_PATTERN)].map((match) => match[0]);
}

function unlabeledNationalCode(lines: readonly string[]): string | null {
  const candidates: string[] = [];
  for (const line of lines) {
    if (lineLooksLikeNonNationalCodeContext(line)) {
      continue;
    }
    for (const code of sixDigitCodesOnLine(line)) {
      candidates.push(code);
    }
  }
  const unique = [...new Set(candidates)];
  if (unique.length === 1) {
    return unique[0] ?? null;
  }
  return null;
}

function resolveNationalCode(lines: readonly string[]): string | null {
  const { completeCodes, hadIncompleteLabeledValue } = scanLabeledNationalCodes(lines);
  const uniqueLabeled = [...new Set(completeCodes)];
  if (uniqueLabeled.length > 1) {
    return null;
  }
  if (uniqueLabeled.length === 1) {
    return uniqueLabeled[0] ?? null;
  }
  if (hadIncompleteLabeledValue) {
    return null;
  }
  return unlabeledNationalCode(lines);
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
  const nationalCode = resolveNationalCode(lines);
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