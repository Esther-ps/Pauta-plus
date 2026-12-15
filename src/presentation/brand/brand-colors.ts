import { PAUTA_PALETTE } from '../theme/pauta-palette.js';

/** Colores de marca Harbor (referencia; en UI usar tokens daisyUI). */
export const PAUTA_BRAND_COLORS = {
  tile: PAUTA_PALETTE.primary,
  deep: PAUTA_PALETTE.deep,
  markAccent: '#8CBFD0',
  wordmarkAccent: '#5A9AAC',
  positive: PAUTA_PALETTE.positive,
  surface: PAUTA_PALETTE.surface,
  background: PAUTA_PALETTE.background,
  ink: PAUTA_PALETTE.text,
  white: '#FFFFFF',
} as const;