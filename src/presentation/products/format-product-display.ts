import { TYPE_MEDICATION_LABEL, TYPE_SUPPLEMENT_LABEL } from './product-content.js';

const FORM_PATTERN =
  /\b(COMPRIMIDOS|COMPRIMIDO|C[AÁ]PSULAS|C[AÁ]PSULA|SUSPENSI[OÓ]N|GRAGEAS|SOBRES|JARABE|GOTAS|PARCHES|INHALADOR|SPRAY|CREMA|POMADA|SOLUCI[OÓ]N|POLVO|PASTILLAS?|MASTICABLES?)\b/i;

const PACK_PATTERN = /,?\s*(\d+[\s.]?(?:comprimidos?|c[aá]psulas?|sobres?|ml|g|dosis|jeringas?).*)/i;

export type ProductDisplayLines = Readonly<{
  title: string;
  subtitle: string;
}>;

export type ProductPackQuantity = Readonly<{
  amount: string;
  unitLabel: string;
}>;

const PACK_COUNT_UNIT_PATTERN =
  /(?:^|[\s,(])(\d+(?:[.,]\d+)?)\s*(comprimidos?|c[aá]psulas?|capsulas?|sobres?|unidades?|dosis|jeringas?|vials?|viales?|envases?)\b/iu;

const PACK_ML_PATTERN = /(?:^|[\s,(])(\d+(?:[.,]\d+)?)\s*ml\b/iu;

const PACK_GRAM_PATTERN = /(?:^|[\s,(])(\d+(?:[.,]\d+)?)\s*g\b(?!\s*\/)/iu;

const CONCENTRATION_IN_SEGMENT =
  /\d+(?:[.,]\d+)?\s*(?:mg|mcg|µg|microgramos?|ui|iu)\b(?:\s*\/\s*ml)?/iu;

function parseAmountNumber(amount: string): number {
  return Number.parseFloat(amount.replace(',', '.'));
}

function formatAmountDisplay(amount: string): string {
  const normalized = amount.trim().replace(/\s/g, '');
  if (normalized.includes(',')) {
    return normalized;
  }
  if (normalized.includes('.')) {
    return normalized.replace('.', ',');
  }
  return normalized;
}

function packUnitLabel(amount: number, unitRaw: string): string {
  const unit = unitRaw.toLowerCase();
  if (unit.startsWith('comprimido')) {
    return amount === 1 ? 'comprimido' : 'comprimidos';
  }
  if (unit.startsWith('cápsula') || unit.startsWith('capsula')) {
    return amount === 1 ? 'cápsula' : 'cápsulas';
  }
  if (unit.startsWith('sobre')) {
    return amount === 1 ? 'sobre' : 'sobres';
  }
  if (unit.startsWith('unidad')) {
    return amount === 1 ? 'unidad' : 'unidades';
  }
  if (unit.startsWith('jeringa')) {
    return amount === 1 ? 'jeringa' : 'jeringas';
  }
  if (unit.startsWith('vial')) {
    return amount === 1 ? 'vial' : 'viales';
  }
  if (unit.startsWith('dosis')) {
    return 'dosis';
  }
  if (unit === 'ml' || unit === 'g') {
    return unit;
  }
  return unitRaw;
}

function packFromCountUnitMatch(match: RegExpMatchArray): ProductPackQuantity | null {
  const amountRaw = match[1];
  const amount = parseAmountNumber(amountRaw);
  if (Number.isNaN(amount) || amount <= 0) {
    return null;
  }
  return {
    amount: formatAmountDisplay(amountRaw),
    unitLabel: packUnitLabel(amount, match[2]),
  };
}

function hasAmbiguousCompoundPack(text: string): boolean {
  if (
    /\d+(?:[.,]\d+)?\s+(?:vials?|viales?|jeringas?|envases?)\s+de\s+\d+(?:[.,]\d+)?\s*(?:ml|g)\b/iu.test(
      text,
    )
  ) {
    return true;
  }
  if (/\d+\s*[x×]\s*\d+(?:[.,]\d+)?\s*(?:ml|g)\b/iu.test(text)) {
    return true;
  }

  const countUnits =
    text.match(
      /\d+(?:[.,]\d+)?\s*(?:comprimidos?|c[aá]psulas?|capsulas?|sobres?|vials?|viales?|jeringas?|unidades?|dosis|envases?)\b/giu,
    ) ?? [];
  const volumes = text.match(/\d+(?:[.,]\d+)?\s*ml\b/giu) ?? [];
  const masses = text.match(/\d+(?:[.,]\d+)?\s*g\b(?!\s*\/)/giu) ?? [];

  if (countUnits.length > 1 || volumes.length > 1 || masses.length > 1) {
    return true;
  }

  if (countUnits.length >= 1 && volumes.length >= 1) {
    return true;
  }

  if (countUnits.length >= 1 && masses.length >= 1) {
    return true;
  }

  return false;
}

function extractPackFromSegment(segment: string): ProductPackQuantity | null {
  const text = segment.trim();
  if (!text) {
    return null;
  }

  if (hasAmbiguousCompoundPack(text)) {
    return null;
  }

  if (/\d+(?:[.,]\d+)?\s*mg\s*\/\s*ml\b/iu.test(text)) {
    return null;
  }

  const countUnitMatch = text.match(PACK_COUNT_UNIT_PATTERN);
  if (countUnitMatch) {
    const before = text.slice(0, countUnitMatch.index ?? 0);
    if (CONCENTRATION_IN_SEGMENT.test(before) && !/,|\(/u.test(before.slice(-3))) {
      return null;
    }
    return packFromCountUnitMatch(countUnitMatch);
  }

  if (CONCENTRATION_IN_SEGMENT.test(text) && !PACK_ML_PATTERN.test(text)) {
    return null;
  }

  const mlMatch = text.match(PACK_ML_PATTERN);
  if (mlMatch && !CONCENTRATION_IN_SEGMENT.test(text.replace(mlMatch[0], ''))) {
    const amount = parseAmountNumber(mlMatch[1]);
    if (!Number.isNaN(amount) && amount > 0) {
      return { amount: formatAmountDisplay(mlMatch[1]), unitLabel: 'ml' };
    }
  }

  if (/mg|mcg|µg|ui|iu|microgramos?/iu.test(text)) {
    return null;
  }

  const gramMatch = text.match(PACK_GRAM_PATTERN);
  if (gramMatch) {
    const amount = parseAmountNumber(gramMatch[1]);
    if (!Number.isNaN(amount) && amount > 0) {
      return { amount: formatAmountDisplay(gramMatch[1]), unitLabel: 'g' };
    }
  }

  return null;
}

function extractPackFromCatalogName(catalogName: string): ProductPackQuantity | null {
  const commaIndex = catalogName.lastIndexOf(',');
  if (commaIndex >= 0) {
    const commaTail = catalogName.slice(commaIndex + 1).trim();
    if (hasAmbiguousCompoundPack(commaTail)) {
      return null;
    }
    const fromTail = extractPackFromSegment(commaTail);
    if (fromTail) {
      return fromTail;
    }
  }

  const formMatch = catalogName.match(FORM_PATTERN);
  if (!formMatch || formMatch.index === undefined) {
    return null;
  }

  const tail = catalogName.slice(formMatch.index);
  const packMatch = tail.match(PACK_PATTERN);
  if (!packMatch?.[1]) {
    return null;
  }

  const packFragment = tail.slice(packMatch.index ?? 0).replace(/^,?\s*/, '').trim();
  if (hasAmbiguousCompoundPack(packFragment)) {
    return null;
  }

  return extractPackFromSegment(packMatch[1]);
}

/** Cantidad legible para el talón del ticket (solo presentación; no cambia datos). */
export function extractProductPackQuantity(presentation: string, catalogName?: string): ProductPackQuantity | null {
  const presentationResult = extractPackFromSegment(presentation.trim());
  if (presentationResult) {
    return presentationResult;
  }

  const catalog = catalogName?.trim() ?? '';
  if (!catalog) {
    return null;
  }

  return extractPackFromCatalogName(catalog);
}

function titleCasePhrase(value: string): string {
  const titled = value
    .toLocaleLowerCase('es')
    .replace(/(^|\s)(\p{L})/gu, (_, space, letter) => `${space}${letter.toLocaleUpperCase('es')}`);
  return titled.replace(/\b(\d+(?:[.,]\d+)?)\s*(Mg|Ml|G|Mcg|Ui|Iu)\b/g, (_, amount, unit) => `${amount} ${unit.toLowerCase()}`);
}

function looksLikeCatalogCimaName(name: string): boolean {
  const letters = name.replace(/[^A-Za-zÁÉÍÓÚÑáéíóúñ]/g, '');
  if (letters.length < 8) {
    return false;
  }
  const upper = letters.replace(/[^A-ZÁÉÍÓÚÑ]/g, '').length;
  return upper / letters.length > 0.55 && FORM_PATTERN.test(name);
}

function formatPresentationPhrase(presentation: string): string {
  return titleCasePhrase(presentation.trim());
}

export function formatProductDisplay(
  name: string,
  productType: 'medication' | 'supplement',
  presentation: string,
): ProductDisplayLines {
  const typeLabel = productType === 'medication' ? TYPE_MEDICATION_LABEL : TYPE_SUPPLEMENT_LABEL;
  const presentationPhrase = presentation.trim() ? formatPresentationPhrase(presentation) : '';

  if (!looksLikeCatalogCimaName(name)) {
    const subtitleParts = [typeLabel];
    if (presentationPhrase) {
      subtitleParts.push(presentationPhrase);
    }
    return {
      title: name.trim(),
      subtitle: subtitleParts.join(' · '),
    };
  }

  const formMatch = name.match(FORM_PATTERN);
  if (!formMatch || formMatch.index === undefined) {
    return {
      title: titleCasePhrase(name.trim()),
      subtitle: [typeLabel, presentationPhrase].filter(Boolean).join(' · '),
    };
  }

  const titlePart = name.slice(0, formMatch.index).trim().replace(/[,;]\s*$/, '');
  const tail = name.slice(formMatch.index).trim();
  const packMatch = tail.match(PACK_PATTERN);
  const formPart = packMatch ? tail.slice(0, packMatch.index).trim() : tail;
  const packPart = packMatch?.[1]?.trim() ?? presentationPhrase;

  const formFormatted = titleCasePhrase(formPart.replace(/,/g, ' '));
  const packFormatted = packPart ? titleCasePhrase(packPart) : presentationPhrase;

  const subtitleTail = [formFormatted, packFormatted].filter(Boolean).join(', ');
  return {
    title: titleCasePhrase(titlePart),
    subtitle: subtitleTail ? `${typeLabel} · ${subtitleTail}` : typeLabel,
  };
}