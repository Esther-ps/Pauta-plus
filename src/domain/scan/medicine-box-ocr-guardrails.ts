/**
 * Límites del flujo OCR on-device (ML Kit). Documentados en docs/security.md y docs/ARCHITECTURE.md.
 */
export const MEDICINE_BOX_OCR_MAX_RAW_TEXT_CHARS = 32_768;
export const MEDICINE_BOX_OCR_MAX_LINES = 400;
export const MEDICINE_BOX_OCR_MAX_LINE_CHARS = 512;
export const MEDICINE_BOX_OCR_MAX_SESSION_ATTEMPTS = 30;
export const MEDICINE_BOX_OCR_RECOGNITION_TIMEOUT_MS = 45_000;

/** Tiempo máximo del análisis local de calidad de imagen antes de continuar con ML Kit. */
export const MEDICINE_BOX_IMAGE_QUALITY_MEASUREMENT_TIMEOUT_MS = 10_000;

export const MEDICINE_BOX_CAPTURE_MAX_WIDTH = 1_920;
export const MEDICINE_BOX_CAPTURE_MAX_HEIGHT = 1_920;
export const MEDICINE_BOX_CAPTURE_QUALITY = 85;

/** Tamaño máximo del fichero de imagen aceptado por el plugin Android (bytes). */
export const MEDICINE_BOX_IMAGE_MAX_BYTES = 12 * 1024 * 1024;

/** Dimensión máxima del lado largo en píxeles (nativo). */
export const MEDICINE_BOX_IMAGE_MAX_DIMENSION_PX = 4_096;

const CONTROL_CHAR_EXCEPT_NEWLINE = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g;

function truncateLine(line: string): string {
  if (line.length <= MEDICINE_BOX_OCR_MAX_LINE_CHARS) {
    return line;
  }
  return line.slice(0, MEDICINE_BOX_OCR_MAX_LINE_CHARS);
}

/**
 * Elimina caracteres de control inesperados, acota líneas y el texto total.
 * No interpreta el contenido como instrucciones; solo prepara entrada para heurísticas de dominio.
 */
export function normalizeMedicineBoxOcrText(rawText: string): string {
  const withoutControls = rawText.replace(CONTROL_CHAR_EXCEPT_NEWLINE, '');
  const lines = withoutControls
    .split(/\r?\n/)
    .map((line) => truncateLine(line.trim()))
    .filter((line) => line.length > 0)
    .slice(0, MEDICINE_BOX_OCR_MAX_LINES);

  let joined = lines.join('\n');
  if (joined.length > MEDICINE_BOX_OCR_MAX_RAW_TEXT_CHARS) {
    joined = joined.slice(0, MEDICINE_BOX_OCR_MAX_RAW_TEXT_CHARS);
  }
  return joined;
}