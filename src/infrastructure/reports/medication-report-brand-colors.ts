/**
 * Colores Harbor para informes PDF (mismos hex que `src/presentation/theme/pauta-palette.ts`).
 * Duplicado aquí para no importar capa presentation desde infrastructure.
 */

function hexToRgb(hex: string): [number, number, number] {
  const normalized = hex.replace('#', '');
  const value = Number.parseInt(normalized, 16);
  return [(value >> 16) & 255, (value >> 8) & 255, value & 255];
}

export const MEDICATION_REPORT_BRAND = {
  tile: hexToRgb('#1D4C5C'),
  deep: hexToRgb('#163A47'),
  markAccent: hexToRgb('#8CBFD0'),
  wordmarkAccent: hexToRgb('#5A9AAC'),
  tableHeader: hexToRgb('#DDE5E8'),
  ink: hexToRgb('#1A2E35'),
} as const;