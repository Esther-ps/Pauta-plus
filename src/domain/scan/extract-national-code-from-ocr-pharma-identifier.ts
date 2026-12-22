import {
  nationalCodeFromPharmaNtinEan13,
  nationalCodeFromPharmaNtinGtin14,
  SPANISH_PHARMA_NTIN_EAN13_PREFIX,
  SPANISH_PHARMA_NTIN_GTIN14_PREFIX,
} from './spanish-pharma-national-code.js';

const PHARMA_PRODUCT_ID_LABEL =
  /(?:\bpc\b|\bgtin\b|\bntin\b|c[oó]d(?:igo)?\s*(?:del\s*)?producto|product\s*code)/i;
const PHARMA_PRODUCT_ID_LABEL_ONLY =
  /^(?:\bpc\b|\bgtin\b|\bntin\b|c[oó]d(?:igo)?\s*(?:del\s*)?producto|product\s*code)\s*[:.]?\s*$/i;

const LOT_SERIAL_EXPIRY_CONTEXT =
  /\b(?:lote|lot|serie|serial|ser(?:ie)?|nsx|cad(?:ucidad)?|caduc|exp(?:ir)?|fab(?:ricaci[oó]n)?|mfg)\b/i;

const DATE_LIKE = /\d{1,2}\s*[/.-]\s*\d{1,2}\s*[/.-]\s*\d{2,4}/;

function normalizeForMatch(text: string): string {
  return text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
}

function lineLooksLikePcLabelOnly(line: string): boolean {
  return /^(?:pc)\s*[:.]?\s*$/i.test(normalizeForMatch(line));
}

function lineLooksLikeSnLabelOnly(line: string): boolean {
  return /^(?:sn)\s*[:.]?\s*$/i.test(normalizeForMatch(line));
}

function lineIsNtinAfterConsecutivePcSnLabels(
  lines: readonly string[],
  index: number,
): boolean {
  if (index < 2) {
    return false;
  }
  const line = lines[index] ?? '';
  if (!lineLooksLikePharmaIdentifierValue(line)) {
    return false;
  }
  const snLine = lines[index - 1] ?? '';
  const pcLine = lines[index - 2] ?? '';
  return lineLooksLikeSnLabelOnly(snLine) && lineLooksLikePcLabelOnly(pcLine);
}

function lineLooksLikeLotSerialOrExpiry(
  line: string,
  previousLine: string | null,
  lines: readonly string[],
  index: number,
): boolean {
  const normalized = normalizeForMatch(line);
  if (LOT_SERIAL_EXPIRY_CONTEXT.test(normalized)) {
    return true;
  }
  if (DATE_LIKE.test(line)) {
    return true;
  }
  if (
    previousLine !== null &&
    /^(?:lote|lot|serie|serial|sn)\s*[:.]?\s*$/i.test(normalizeForMatch(previousLine))
  ) {
    if (lineIsNtinAfterConsecutivePcSnLabels(lines, index)) {
      return false;
    }
    return true;
  }
  return false;
}

function lineIsExplicitSerialNumber(line: string): boolean {
  const normalized = normalizeForMatch(line);
  if (/^\s*sn\s*[:.]?\s+\S/i.test(normalized) && !/\b(?:pc|gtin|ntin)\b/i.test(normalized)) {
    return true;
  }
  return /^\s*sn\s+/i.test(normalized) && !/\b(?:pc|gtin|ntin)\b/i.test(normalized);
}

function pharmaNationalCodesFromDigitRuns(text: string): string[] {
  const compact = text.replace(/\D/g, '');
  const codes: string[] = [];

  for (let index = 0; index <= compact.length - 14; index += 1) {
    const gtin14 = compact.slice(index, index + 14);
    if (!gtin14.startsWith(SPANISH_PHARMA_NTIN_GTIN14_PREFIX)) {
      continue;
    }
    const cn = nationalCodeFromPharmaNtinGtin14(gtin14);
    if (cn !== null) {
      codes.push(cn);
    }
  }

  for (let index = 0; index <= compact.length - 13; index += 1) {
    const ean13 = compact.slice(index, index + 13);
    if (!ean13.startsWith(SPANISH_PHARMA_NTIN_EAN13_PREFIX)) {
      continue;
    }
    const cn = nationalCodeFromPharmaNtinEan13(ean13);
    if (cn !== null) {
      codes.push(cn);
    }
  }

  return codes;
}

function lineLooksLikePharmaIdentifierValue(line: string): boolean {
  const compact = line.replace(/\D/g, '');
  if (compact.length < 13 || compact.length > 16) {
    return false;
  }
  return (
    compact.startsWith(SPANISH_PHARMA_NTIN_GTIN14_PREFIX) ||
    compact.startsWith(SPANISH_PHARMA_NTIN_EAN13_PREFIX)
  );
}

function uniqueSingleSixDigit(codes: readonly string[]): string | null {
  const seen = new Set<string>();
  for (const code of codes) {
    if (/^\d{6}$/.test(code)) {
      seen.add(code);
    }
  }
  if (seen.size === 1) {
    return [...seen][0] ?? null;
  }
  return null;
}

/**
 * Extrae CN desde GTIN/NTIN farmacéutico impreso (PC, GTIN, NTIN), en la misma línea o en la siguiente.
 */
export function nationalCodeFromOcrPharmaProductIdentifiers(lines: readonly string[]): string | null {
  const candidates: string[] = [];

  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index] ?? '';
    const previousLine = index > 0 ? lines[index - 1] : null;
    if (lineLooksLikeLotSerialOrExpiry(line, previousLine ?? null, lines, index)) {
      continue;
    }
    if (lineIsExplicitSerialNumber(line)) {
      continue;
    }

    const normalized = normalizeForMatch(line);
    if (lineIsNtinAfterConsecutivePcSnLabels(lines, index)) {
      candidates.push(...pharmaNationalCodesFromDigitRuns(line));
      continue;
    }
    if (PHARMA_PRODUCT_ID_LABEL.test(normalized)) {
      candidates.push(...pharmaNationalCodesFromDigitRuns(line));
      const nextLine = lines[index + 1];
      if (
        nextLine &&
        !lineLooksLikeLotSerialOrExpiry(nextLine, line, lines, index + 1) &&
        (PHARMA_PRODUCT_ID_LABEL_ONLY.test(normalized) ||
          pharmaNationalCodesFromDigitRuns(line).length === 0)
      ) {
        candidates.push(...pharmaNationalCodesFromDigitRuns(nextLine));
      }
      continue;
    }

    if (lineLooksLikePharmaIdentifierValue(line)) {
      candidates.push(...pharmaNationalCodesFromDigitRuns(line));
    }
  }

  return uniqueSingleSixDigit(candidates);
}