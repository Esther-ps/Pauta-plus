/**
 * Colores de marca para informes PDF (mismos hex que `src/presentation/theme/pauta-palette.ts`).
 * Duplicado aquí para no importar capa presentation desde infrastructure.
 */

function hexToRgb(hex: string): [number, number, number] {
  const normalized = hex.replace('#', '');
  const value = Number.parseInt(normalized, 16);
  return [(value >> 16) & 255, (value >> 8) & 255, value & 255];
}

export const MEDICATION_REPORT_BRAND = {
  tile: hexToRgb('#0B1733'),
  deep: hexToRgb('#070F1F'),
  markAccent: hexToRgb('#E8A317'),
  wordmarkAccent: hexToRgb('#E8A317'),
  tableHeader: hexToRgb('#E8EDF5'),
  ink: hexToRgb('#0B1733'),
} as const;