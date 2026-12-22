import type { DomainError } from '../errors/domain-error.js';
import { scanTextMissing } from '../errors/catalog.js';
import type { MedicineBoxLabel } from './medicine-box-label.js';
import { normalizeMedicineBoxOcrText } from './medicine-box-ocr-guardrails.js';

const NATIONAL_CODE_PATTERN = /(?<!\d)\d{6}(?!\d)/g;
/** CN, C.N., Código nacional y variantes seguidas del valor impreso en el envase (global por línea). */
const NATIONAL_CODE_LABELED_VALUE_G =
  /(?:c[oó]d(?:igo)?\.?\s*n(?:acional)?|c\.?\s*n\.?|\bcn\b)\s*[:.]?\s*([\d\s.\-/A-Za-z]{1,16})/gi;
const NATIONAL_CODE_LABEL_ONLY =
  /^(?:c[oó]d(?:igo)?\.?\s*n(?:acional)?|c\.?\s*n\.?|\bcn\b)\s*[:.]?\s*$/i;
const LOT_LABEL_ONLY = /^(?:lote|lot)\s*[:.]?\s*$/i;
/** Líneas de lote, caducidad u otros identificadores: no usar sus dígitos como CN sin etiqueta. */
const NON_NATIONAL_CODE_CONTEXT =
  /\b(?:lote|lot|cad(?:ucidad)?|caduc|exp(?:ir)?|fab(?:ricaci[oó]n)?|nsx|mfg|barcode|c[oó]d(?:igo)?\s*(?:de\s*)?barras|ean|gtin)\b/i;
const CONCENTRATION_PATTERN =
  /\d+(?:[.,]\d+)?\s*(?:mg|mcg|µg|ui|iu|ml|g|%)(?:\s*\/\s*(?:ml|g|dosis|comprimido))?/gi;
const ACTIVE_INGREDIENT_LINE = /^(principio\s+activo|composici[oó]n)\s*:?\s*(.*)$/i;

const PRESENTATION_FORMS = [
  'comprimido',
  'capsula',
  'tableta',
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
  'ampolla',
  'vial',
  'unidad',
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
  if (/[A-Za-z]/.test(raw)) {
    return null;
  }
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

function registerLabeledNationalCodeFragment(
  fragment: string,
  scan: LabeledNationalCodeScan,
): void {
  const trimmed = fragment.trim();
  if (trimmed.length === 0 || !/\d/.test(trimmed)) {
    scan.hadIncompleteLabeledValue = true;
    return;
  }
  const normalized = nationalCodeDigitsFromPrintedValue(trimmed);
  if (normalized !== null) {
    scan.completeCodes.push(normalized);
    return;
  }
  scan.hadIncompleteLabeledValue = true;
}

function scanLabeledNationalCodes(lines: readonly string[]): LabeledNationalCodeScan {
  const scan: LabeledNationalCodeScan = {
    completeCodes: [],
    hadIncompleteLabeledValue: false,
  };

  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index] ?? '';
    const pattern = new RegExp(NATIONAL_CODE_LABELED_VALUE_G.source, NATIONAL_CODE_LABELED_VALUE_G.flags);
    for (const match of line.matchAll(pattern)) {
      registerLabeledNationalCodeFragment(match[1] ?? '', scan);
    }

    if (NATIONAL_CODE_LABEL_ONLY.test(normalizeForMatch(line))) {
      const nextLine = lines[index + 1];
      if (nextLine) {
        registerLabeledNationalCodeFragment(nextLine, scan);
      } else {
        scan.hadIncompleteLabeledValue = true;
      }
    }
  }

  return scan;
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

function lineInheritsLotContext(previousLine: string | null): boolean {
  if (previousLine === null) {
    return false;
  }
  return LOT_LABEL_ONLY.test(normalizeForMatch(previousLine));
}

function sixDigitCodesOnLine(line: string): string[] {
  return [...line.matchAll(NATIONAL_CODE_PATTERN)].map((match) => match[0]);
}

function lineIsIsolatedNationalCodeCandidate(line: string, previousLine: string | null): boolean {
  if (lineLooksLikeNonNationalCodeContext(line) || lineInheritsLotContext(previousLine)) {
    return false;
  }
  const trimmed = line.trim();
  if (/\p{L}/u.test(trimmed)) {
    return false;
  }
  if (!/^[\d\s.\-/]+$/.test(trimmed)) {
    return false;
  }
  if (nationalCodeDigitsFromPrintedValue(trimmed) === null) {
    return false;
  }
  return sixDigitCodesOnLine(trimmed).length === 1;
}

function unlabeledNationalCode(lines: readonly string[]): string | null {
  const candidates: string[] = [];
  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index] ?? '';
    const previousLine = index > 0 ? lines[index - 1] : null;
    if (!lineIsIsolatedNationalCodeCandidate(line, previousLine ?? null)) {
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

function lineLooksLikePresentation(line: string): boolean {
  const normalized = normalizeForMatch(line);
  return PRESENTATION_FORMS.some((form) => normalized.includes(form));
}

function linesWithPresentationForm(lines: readonly string[]): string[] {
  return lines.filter((line) => lineLooksLikePresentation(line));
}

function linesWithActiveIngredient(lines: readonly string[]): Array<{ line: string; value: string; extraLines: string[] }> {
  const found: Array<{ line: string; value: string; extraLines: string[] }> = [];
  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index] ?? '';
    const match = line.match(ACTIVE_INGREDIENT_LINE);
    if (!match) {
      continue;
    }
    let value = match[2]?.trim() ?? '';
    const extraLines: string[] = [];
    if (value.length === 0) {
      const nextLine = lines[index + 1];
      if (
        nextLine &&
        lineHasLetter(nextLine) &&
        !lineLooksLikePresentation(nextLine) &&
        !uniqueConcentration(nextLine)
      ) {
        value = nextLine.trim();
        extraLines.push(nextLine);
      }
    }
    if (value.length === 0) {
      continue;
    }
    found.push({ line, value, extraLines });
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
    if (lineLooksLikeNonNationalCodeContext(line)) {
      return false;
    }
    if (isOnlyNationalCodeLine(line, nationalCode)) {
      return false;
    }
    if (isOnlyConcentrationLine(line, concentration)) {
      return false;
    }
    if (lineLooksLikePresentation(line) && line.length < 40) {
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
    for (const extra of entry.extraLines) {
      excluded.add(extra);
    }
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