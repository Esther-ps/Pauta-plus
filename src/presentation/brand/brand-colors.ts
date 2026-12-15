import { PAUTA_PALETTE } from '../theme/pauta-palette.js';

/** Colores de marca Azul noche (referencia; en UI usar tokens daisyUI). */
export const PAUTA_BRAND_COLORS = {
  tile: PAUTA_PALETTE.deep,
  deep: PAUTA_PALETTE.background,
  markAccent: PAUTA_PALETTE.primary,
  wordmarkAccent: PAUTA_PALETTE.primary,
  positive: PAUTA_PALETTE.positive,
  surface: PAUTA_PALETTE.surface,
  background: PAUTA_PALETTE.background,
  ink: PAUTA_PALETTE.text,
  white: '#FFFFFF',
} as const;