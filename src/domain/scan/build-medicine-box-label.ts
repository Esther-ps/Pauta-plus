import type { DomainError } from '../errors/domain-error.js';
import { scanTextMissing } from '../errors/catalog.js';
import type { MedicineBoxLabel } from './medicine-box-label.js';
import {
  canonicalConcentrationToken,
  concentrationCandidatesOnLine,
  lineLooksLikePackQuantity,
  resolveMedicineBoxConcentration,
} from './extract-medicine-box-concentration.js';
import { nationalCodeFromOcrPharmaProductIdentifiers } from './extract-national-code-from-ocr-pharma-identifier.js';
import {
  isLogisticsLine,
  lineContainsPharmaceuticalForm,
  lineInheritsCodeLabel,
  lineInheritsLogisticsLabel,
  lineLooksLikeActiveIngredientHeader,
  lineLooksLikeActiveIngredientUnlabeled,
  lineLooksLikeAdministrativeLine,
  lineLooksLikeAlphanumericIdentifierValue,
  lineLooksLikeCommercialPhraseNotActive,
  lineLooksLikeConfidentUnlabeledActive,
  lineLooksLikeSerialNumberTaggedLine,
  lineLooksLikeInnStrengthLine,
  lineLooksLikeCommercialSubtitle,
  lineLooksLikeCodeLabelOnly,
  lineLooksLikeFormOnlyPresentation,
  lineLooksLikeLogisticsTaggedLine,
  lineLooksLikePackCountOnly,
  logisticsLineIndices,
  normalizeOcrLineForMatch,
} from './medicine-box-ocr-line-roles.js';
import { normalizeMedicineBoxOcrText } from './medicine-box-ocr-guardrails.js';

const NATIONAL_CODE_PATTERN = /(?<!\d)\d{6}(?!\d)/g;
/** CN, C.N., Código nacional y variantes seguidas del valor impreso en el envase (global por línea). */
const NATIONAL_CODE_LABELED_VALUE_G =
  /(?:c[oó]d(?:igo)?\.?\s*n(?:acional)?|c\.?\s*n\.?|\bcn\b)\s*[:.]?\s*([\d\s.\-/A-Za-z]{1,16})/gi;
const NATIONAL_CODE_LABEL_ONLY =
  /^(?:c[oó]d(?:igo)?\.?\s*n(?:acional)?|c\.?\s*n\.?|\bcn\b)\s*[:.]?\s*$/i;
/** Líneas de lote, caducidad u otros identificadores: no usar sus dígitos como CN sin etiqueta. */
const ACTIVE_INGREDIENT_LINE =
  /^(?:principio\s+activo|composici[oó]n|ingredientes?|contiene)\s*:?\s*(.*)$/i;

const MAX_COMMERCIAL_HEADER_LINES = 3;
const MAX_COMMERCIAL_HEADER_CHARS = 80;

function normalizeForMatch(text: string): string {
  return normalizeOcrLineForMatch(text);
}

function splitLines(rawText: string): string[] {
  return rawText
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0);
}

/** CN impreso como `728979:1` (dígito de control tras dos puntos), con ruido OCR opcional tras el control. */
const NATIONAL_CODE_COLON_CHECK_ON_LINE = /(?<!\d)(\d{6})\s*:\s*\d/;

function nationalCodeDigitsFromPrintedValue(raw: string): string | null {
  const trimmed = raw.trim();
  const colonCheck = trimmed.match(/^(\d{6})\s*:\s*\d/);
  if (colonCheck?.[1]) {
    return colonCheck[1];
  }
  if (/[A-Za-z]/.test(trimmed)) {
    return null;
  }
  const digits = trimmed.replace(/\D/g, '');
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
  return lineLooksLikeLogisticsTaggedLine(line);
}

function sixDigitCodesOnLine(line: string): string[] {
  return [...line.matchAll(NATIONAL_CODE_PATTERN)].map((match) => match[0]);
}

function lineHasLongDigitRun(line: string): boolean {
  return /\d{8,}/.test(line.replace(/\s/g, ''));
}

function lineInheritsSerialOrLotLabel(previousLine: string | null): boolean {
  if (previousLine === null) {
    return false;
  }
  const normalized = normalizeForMatch(previousLine);
  return /^(?:lote|lot|serie|serial|sn)\s*[:.]?\s*$/i.test(normalized);
}

function lineShouldNotContributeUnlabeledCn(line: string, previousLine: string | null): boolean {
  if (lineLooksLikeSerialNumberTaggedLine(line)) {
    return true;
  }
  if (lineLooksLikeNonNationalCodeContext(line)) {
    return true;
  }
  if (lineInheritsLogisticsLabel(previousLine)) {
    return true;
  }
  if (lineInheritsSerialOrLotLabel(previousLine)) {
    return true;
  }
  if (lineLooksLikePackQuantity(line)) {
    return true;
  }
  if (lineHasLongDigitRun(line)) {
    return true;
  }
  if (lineLooksLikeCodeLabelOnly(line)) {
    return true;
  }
  return false;
}

function nationalCodeFromDigitOnlyLine(line: string): string | null {
  const trimmed = line.trim();
  if (NATIONAL_CODE_COLON_CHECK_ON_LINE.test(trimmed)) {
    const match = trimmed.match(NATIONAL_CODE_COLON_CHECK_ON_LINE);
    return match?.[1] ?? null;
  }
  if (!/^[\d\s.\-/]+$/.test(trimmed)) {
    return null;
  }
  return nationalCodeDigitsFromPrintedValue(trimmed);
}

function nationalCodeFromColonCheckLines(lines: readonly string[]): string | null {
  const codes: string[] = [];
  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index] ?? '';
    const previousLine = index > 0 ? lines[index - 1] : null;
    if (lineShouldNotContributeUnlabeledCn(line, previousLine ?? null)) {
      continue;
    }
    const match = line.match(NATIONAL_CODE_COLON_CHECK_ON_LINE);
    if (match?.[1]) {
      codes.push(match[1]);
    }
  }
  const unique = [...new Set(codes)];
  if (unique.length === 1) {
    return unique[0] ?? null;
  }
  if (unique.length > 1) {
    return null;
  }
  return null;
}

function unlabeledNationalCode(lines: readonly string[]): string | null {
  const candidates: string[] = [];
  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index] ?? '';
    const previousLine = index > 0 ? lines[index - 1] : null;
    if (lineShouldNotContributeUnlabeledCn(line, previousLine ?? null)) {
      continue;
    }

    const digitOnly = nationalCodeFromDigitOnlyLine(line);
    if (digitOnly !== null) {
      candidates.push(digitOnly);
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
  const { completeCodes } = scanLabeledNationalCodes(lines);
  const uniqueLabeled = [...new Set(completeCodes)];
  if (uniqueLabeled.length > 1) {
    return null;
  }
  if (uniqueLabeled.length === 1) {
    return uniqueLabeled[0] ?? null;
  }

  const pharmaIdentifierCode = nationalCodeFromOcrPharmaProductIdentifiers(lines);
  if (pharmaIdentifierCode !== null) {
    return pharmaIdentifierCode;
  }

  const colonCheckCode = nationalCodeFromColonCheckLines(lines);
  if (colonCheckCode !== null) {
    return colonCheckCode;
  }

  return unlabeledNationalCode(lines);
}

function lineLooksLikePresentation(line: string): boolean {
  if (lineLooksLikePackQuantity(line)) {
    return true;
  }
  const normalized = normalizeForMatch(line);
  return lineContainsPharmaceuticalForm(line) && /^\d+(?:[.,]\d+)?\s/.test(normalized);
}

function lineStopsActiveIngredientContinuation(line: string): boolean {
  if (lineLooksLikeAdministrativeLine(line)) {
    return true;
  }
  if (lineLooksLikeLogisticsTaggedLine(line)) {
    return true;
  }
  if (lineLooksLikeCodeLabelOnly(line)) {
    return true;
  }
  if (lineLooksLikeActiveIngredientHeader(line)) {
    return true;
  }
  if (lineLooksLikePackQuantity(line)) {
    return true;
  }
  if (lineLooksLikePresentation(line)) {
    return true;
  }
  if (lineLooksLikeFormOnlyPresentation(line)) {
    return true;
  }
  const conc = concentrationCandidatesOnLine(line);
  if (conc.length > 0) {
    const withoutDose = line.replace(conc[0] ?? '', '').trim();
    if (!lineHasLetter(withoutDose)) {
      return true;
    }
  }
  return false;
}

type ActiveIngredientBlock = {
  headerLine: string;
  value: string;
  consumedLines: string[];
};

function resolveActiveIngredientBlocks(lines: readonly string[]): ActiveIngredientBlock[] {
  const logistics = logisticsLineIndices(lines);
  const blocks: ActiveIngredientBlock[] = [];

  for (let index = 0; index < lines.length; index += 1) {
    if (logistics.has(index)) {
      continue;
    }
    const line = lines[index] ?? '';
    const match = line.match(ACTIVE_INGREDIENT_LINE);
    if (!match) {
      continue;
    }
    const parts: string[] = [];
    const consumedLines: string[] = [line];
    const inline = match[1]?.trim() ?? '';
    if (inline.length > 0) {
      parts.push(inline);
    }
    let cursor = index + 1;
    while (cursor < lines.length) {
      if (logistics.has(cursor)) {
        break;
      }
      const nextLine = lines[cursor] ?? '';
      if (lineStopsActiveIngredientContinuation(nextLine)) {
        break;
      }
      if (!lineHasLetter(nextLine)) {
        break;
      }
      parts.push(nextLine.trim());
      consumedLines.push(nextLine);
      cursor += 1;
    }
    if (parts.length === 0) {
      continue;
    }
    blocks.push({
      headerLine: line,
      value: parts.join(' '),
      consumedLines,
    });
  }

  return blocks;
}

type PresentationResult = { text: string; consumedLines: string[] };

type PresentationCandidate = { text: string; consumedLines: string[] };

function resolvePresentation(lines: readonly string[]): PresentationResult | null {
  const logistics = logisticsLineIndices(lines);
  const packLines: PresentationCandidate[] = [];
  const skipIndices = new Set<number>();

  for (let index = 0; index < lines.length; index += 1) {
    if (skipIndices.has(index) || logistics.has(index)) {
      continue;
    }
    const line = lines[index] ?? '';
    if (lineLooksLikePackCountOnly(line)) {
      const next = lines[index + 1];
      if (
        next &&
        !logistics.has(index + 1) &&
        lineLooksLikeFormOnlyPresentation(next)
      ) {
        packLines.push({
          text: `${line} ${next}`.trim(),
          consumedLines: [line, next],
        });
        skipIndices.add(index + 1);
        continue;
      }
    }
    if (lineLooksLikePackQuantity(line) || lineLooksLikePresentation(line)) {
      packLines.push({ text: line, consumedLines: [line] });
    }
  }

  if (packLines.length === 1) {
    const entry = packLines[0];
    if (!entry) {
      return null;
    }
    if (entry.consumedLines.length === 1) {
      const line = entry.consumedLines[0];
      const lineIndex = lines.indexOf(line);
      const next = lineIndex >= 0 ? lines[lineIndex + 1] : undefined;
      if (
        line !== undefined &&
        next &&
        lineIndex >= 0 &&
        !logistics.has(lineIndex + 1) &&
        lineLooksLikeFormOnlyPresentation(next) &&
        !lineLooksLikeFormOnlyPresentation(line)
      ) {
        return {
          text: `${line} ${next}`.trim(),
          consumedLines: [line, next],
        };
      }
    }
    return { text: entry.text, consumedLines: entry.consumedLines };
  }

  const formOnlyLines = lines
    .map((line, index) => ({ line, index }))
    .filter((entry) => !logistics.has(entry.index) && lineLooksLikeFormOnlyPresentation(entry.line));
  if (packLines.length === 0 && formOnlyLines.length === 1) {
    const only = formOnlyLines[0];
    if (!only) {
      return null;
    }
    return { text: only.line, consumedLines: [only.line] };
  }

  return null;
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

function lineIsOnlyConcentration(line: string, concentration: string | null): boolean {
  const onLine = concentrationCandidatesOnLine(line);
  if (onLine.length !== 1) {
    return false;
  }
  const dose = onLine[0] ?? '';
  if (line.replace(dose, '').trim().length > 0) {
    return false;
  }
  if (concentration === null) {
    return true;
  }
  return canonicalConcentrationToken(dose) === canonicalConcentrationToken(concentration);
}

function enforceCommercialHeaderLimit(text: string): string {
  const trimmed = text.trim();
  if (trimmed.length <= MAX_COMMERCIAL_HEADER_CHARS) {
    return trimmed;
  }
  const clipped = trimmed.slice(0, MAX_COMMERCIAL_HEADER_CHARS);
  const lastSpace = clipped.lastIndexOf(' ');
  if (lastSpace > 0) {
    return clipped.slice(0, lastSpace).trim();
  }
  return clipped.trim();
}

function commercialNameWithoutEmbeddedDose(line: string): string {
  const doses = concentrationCandidatesOnLine(line);
  if (doses.length !== 1) {
    return line.trim();
  }
  const dose = doses[0] ?? '';
  const stripped = line.replace(dose, '').replace(/\s+/g, ' ').trim();
  return stripped.length > 0 ? stripped : line.trim();
}

function isCommercialNameCandidate(
  line: string,
  index: number,
  excludedLines: ReadonlySet<string>,
  nationalCode: string | null,
  concentration: string | null,
  logistics: ReadonlySet<number>,
  previousLine: string | null,
  headerStartIndex: number | null,
): boolean {
  if (logistics.has(index)) {
    return false;
  }
  if (excludedLines.has(line)) {
    return false;
  }
  if (!lineHasLetter(line)) {
    return false;
  }
  if (lineLooksLikeAdministrativeLine(line)) {
    return false;
  }
  if (lineLooksLikeCommercialPhraseNotActive(line)) {
    return false;
  }
  if (lineLooksLikeActiveIngredientHeader(line)) {
    return false;
  }
  if (lineLooksLikeCodeLabelOnly(line)) {
    return false;
  }
  if (lineInheritsCodeLabel(previousLine)) {
    return false;
  }
  if (isLogisticsLine(line, previousLine)) {
    return false;
  }
  if (isOnlyNationalCodeLine(line, nationalCode)) {
    return false;
  }
  if (lineIsOnlyConcentration(line, concentration)) {
    return false;
  }
  if (lineLooksLikeAlphanumericIdentifierValue(line, previousLine)) {
    return false;
  }
  if (lineLooksLikeConfidentUnlabeledActive(line)) {
    return false;
  }
  if (lineLooksLikePresentation(line)) {
    return false;
  }
  if (lineLooksLikeFormOnlyPresentation(line)) {
    return false;
  }
  if (lineLooksLikeActiveIngredientUnlabeled(line)) {
    return false;
  }
  if (headerStartIndex !== null && index !== headerStartIndex && lineLooksLikeInnStrengthLine(line)) {
    return false;
  }
  return true;
}

function resolveCommercialName(
  lines: readonly string[],
  excludedLines: ReadonlySet<string>,
  nationalCode: string | null,
  concentration: string | null,
): string | null {
  const logistics = logisticsLineIndices(lines);
  let startIndex = 0;
  while (startIndex < lines.length && logistics.has(startIndex)) {
    startIndex += 1;
  }

  const firstLine = lines[startIndex];
  if (firstLine === undefined) {
    return null;
  }
  const firstPrevious = startIndex > 0 ? lines[startIndex - 1] : null;
  if (
    !isCommercialNameCandidate(
      firstLine,
      startIndex,
      excludedLines,
      nationalCode,
      concentration,
      logistics,
      firstPrevious ?? null,
      startIndex,
    )
  ) {
    return null;
  }

  const headerParts = [firstLine.trim()];
  while (headerParts.length < MAX_COMMERCIAL_HEADER_LINES) {
    const nextIndex = startIndex + headerParts.length;
    const nextLine = lines[nextIndex];
    const previousHeader = headerParts[headerParts.length - 1] ?? firstLine;
    if (nextLine === undefined) {
      break;
    }
    const requireHint = headerParts.length >= 2;
    if (
      lineLooksLikeActiveIngredientUnlabeled(nextLine) ||
      !lineLooksLikeCommercialSubtitle(previousHeader, nextLine, { requireHint }) ||
      !isCommercialNameCandidate(
        nextLine,
        nextIndex,
        excludedLines,
        nationalCode,
        concentration,
        logistics,
        previousHeader,
        startIndex,
      )
    ) {
      break;
    }
    headerParts.push(nextLine.trim());
  }

  const headerEndIndex = startIndex + headerParts.length;
  const bodyCandidates: string[] = [];
  for (let index = 0; index < lines.length; index += 1) {
    if (index >= startIndex && index < headerEndIndex) {
      continue;
    }
    const line = lines[index] ?? '';
    const previousLine = index > 0 ? lines[index - 1] : null;
    if (
      isCommercialNameCandidate(
        line,
        index,
        excludedLines,
        nationalCode,
        concentration,
        logistics,
        previousLine ?? null,
        startIndex,
      )
    ) {
      bodyCandidates.push(line);
    }
  }

  if (headerParts.length > 0 && bodyCandidates.length === 0) {
    const joined = headerParts.join(' ');
    return commercialNameWithoutEmbeddedDose(enforceCommercialHeaderLimit(joined));
  }

  if (headerParts.length === 0 && bodyCandidates.length === 1) {
    const single = bodyCandidates[0];
    return single !== undefined
      ? commercialNameWithoutEmbeddedDose(enforceCommercialHeaderLimit(single))
      : null;
  }

  return null;
}

function resolveUnlabeledActiveIngredient(
  lines: readonly string[],
  excluded: ReadonlySet<string>,
  logistics: ReadonlySet<number>,
): string | null {
  const matches: string[] = [];
  for (let index = 0; index < lines.length; index += 1) {
    if (logistics.has(index)) {
      continue;
    }
    const line = lines[index] ?? '';
    const previousLine = index > 0 ? lines[index - 1] : null;
    if (excluded.has(line)) {
      continue;
    }
    if (lineLooksLikeAlphanumericIdentifierValue(line, previousLine ?? null)) {
      continue;
    }
    if (lineLooksLikeConfidentUnlabeledActive(line)) {
      matches.push(line.trim());
    }
  }
  if (matches.length === 1) {
    return matches[0] ?? null;
  }
  return null;
}

export function buildMedicineBoxLabel(rawText: string): MedicineBoxLabel | DomainError {
  const lines = splitLines(normalizeMedicineBoxOcrText(rawText));
  if (lines.length === 0) {
    return scanTextMissing();
  }

  const nationalCode = resolveNationalCode(lines);
  const concentration = resolveMedicineBoxConcentration(lines);

  const presentationResult = resolvePresentation(lines);
  const presentation = presentationResult?.text ?? null;

  const activeBlocks = resolveActiveIngredientBlocks(lines);
  const logistics = logisticsLineIndices(lines);

  const excluded = new Set<string>();
  if (presentationResult !== null) {
    for (const consumed of presentationResult.consumedLines) {
      excluded.add(consumed);
    }
  }
  for (const block of activeBlocks) {
    for (const consumed of block.consumedLines) {
      excluded.add(consumed);
    }
  }

  let activeIngredient: string | null = null;
  if (activeBlocks.length === 1) {
    activeIngredient = activeBlocks[0]?.value ?? null;
  } else if (activeBlocks.length === 0) {
    activeIngredient = resolveUnlabeledActiveIngredient(lines, excluded, logistics);
    if (activeIngredient !== null) {
      for (const line of lines) {
        if (line.trim() === activeIngredient) {
          excluded.add(line);
        }
      }
    }
  }

  const commercialName = resolveCommercialName(lines, excluded, nationalCode, concentration);

  return {
    lines,
    commercialName,
    activeIngredient,
    concentration,
    presentation,
    nationalCode,
  };
}