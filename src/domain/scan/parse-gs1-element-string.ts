const GS1_FNC1 = '\x1d';

type Gs1Parsed = Readonly<{
  byAi: Readonly<Record<string, string>>;
}>;

const FIXED_LENGTH_AI: Readonly<Record<string, number>> = {
  '00': 18,
  '01': 14,
  '02': 14,
  '17': 6,
};

function parseParenthesizedGs1(raw: string): Gs1Parsed {
  const byAi: Record<string, string> = {};
  const pattern = /\((\d{2,4})\)([^(\x1d]+)/g;
  for (const match of raw.matchAll(pattern)) {
    const ai = match[1];
    const value = match[2]?.trim();
    if (ai && value) {
      byAi[ai] = value;
    }
  }
  return { byAi };
}

function parseConcatenatedGs1(raw: string): Gs1Parsed {
  const byAi: Record<string, string> = {};
  let index = 0;
  const normalized = raw.split(GS1_FNC1).join(GS1_FNC1);

  while (index < normalized.length) {
    if (normalized[index] === GS1_FNC1) {
      index += 1;
      continue;
    }

    let ai: string | null = null;
  let fixedLength: number | undefined;
    for (const key of Object.keys(FIXED_LENGTH_AI)) {
      if (normalized.startsWith(key, index)) {
        ai = key;
        fixedLength = FIXED_LENGTH_AI[key];
        break;
      }
    }
    if (ai === null) {
      for (const candidate of ['712', '714', '10', '21']) {
        if (normalized.startsWith(candidate, index)) {
          ai = candidate;
          break;
        }
      }
    }
    if (ai === null) {
      index += 1;
      continue;
    }

    index += ai.length;
    if (fixedLength !== undefined) {
      byAi[ai] = normalized.slice(index, index + fixedLength);
      index += fixedLength;
      continue;
    }

    const nextSep = normalized.indexOf(GS1_FNC1, index);
    const value = nextSep === -1 ? normalized.slice(index) : normalized.slice(index, nextSep);
    byAi[ai] = value;
    index = nextSep === -1 ? normalized.length : nextSep + 1;
  }

  return { byAi };
}

/** Parsea Data Matrix GS1 con paréntesis o separadores FNC1 (ASCII 29). */
export function parseGs1ElementString(raw: string): Gs1Parsed {
  const trimmed = raw.trim();
  if (trimmed.includes('(')) {
    return parseParenthesizedGs1(trimmed);
  }
  return parseConcatenatedGs1(trimmed);
}

export function gs1PayloadHasRestrictedProductMetadata(byAi: Readonly<Record<string, string>>): boolean {
  return Boolean(byAi['10'] || byAi['17'] || byAi['21']);
}