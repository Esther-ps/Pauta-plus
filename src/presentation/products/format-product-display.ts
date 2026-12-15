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

const QUANTITY_PATTERN =
  /(\d+)\s*(comprimidos?|c[aá]psulas?|sobres?|unidades?|ml|g|dosis|jeringas?)/i;

/** Cantidad legible para el talón del ticket (solo presentación; no cambia datos). */
export function extractProductPackQuantity(presentation: string, catalogName?: string): ProductPackQuantity | null {
  for (const source of [presentation, catalogName ?? '']) {
    const trimmed = source.trim();
    if (!trimmed) {
      continue;
    }
    const match = trimmed.match(QUANTITY_PATTERN);
    if (match) {
      return { amount: match[1], unitLabel: 'unidades' };
    }
  }
  return null;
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