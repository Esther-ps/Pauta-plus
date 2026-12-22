const GS1_FNC1 = '\x1d';

/** Prefijos de identificador de simbología ISO (p. ej. `]d2` en Data Matrix GS1). */
const SYMBOLOGY_PREFIX = /^\][A-Za-z]\d/;

/**
 * Normaliza el valor devuelto por ML Kit / lectores antes de parsear AIs GS1.
 * No conserva lote, serie ni caducidad; solo prepara el string para `parseGs1ElementString`.
 */
export function normalizeGs1BarcodeRawValue(raw: string): string {
  let value = raw.trim();
  if (SYMBOLOGY_PREFIX.test(value)) {
    value = value.slice(3);
  }
  while (value.startsWith(GS1_FNC1)) {
    value = value.slice(1);
  }
  return value;
}