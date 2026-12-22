/**
 * Textos OCR anonimizados (marcas y códigos ficticios) para regresión del borrador.
 */

/** Medicamento con cabecera en dos líneas y lote intercalado (no debe ser nombre comercial). */
export const OCR_FIXTURE_SPLIT_COMMERCIAL_HEADER = `VITAMARIN COMPLEX
Complejo multivitaminico
Principio activo: acido ascorbico
500 mg
Envase de 30 capsulas
712729
Lote
998877
Cad. 12/2028`;

/** Suplemento con bloque Ingredientes multilínea. */
export const OCR_FIXTURE_SUPPLEMENT_INGREDIENTS = `CALCIUM-K PLUS
Suplemento alimenticio
Ingredientes: carbonato de calcio, vitamina D3
1200 mg
60 perlas
Codigo barras 8412345678901`;

/** Misma concentración repetida en cabecera y composición. */
export const OCR_FIXTURE_REPEATED_STRENGTH = `ANALGESIN 500 mg
Paracetamol 500 mg
30 comprimidos`;

/** OCR real Ferplex (cabecera): marca + presentación + INN en mayúsculas. */
export const OCR_FIXTURE_FERPLEX_HEADER = `FERPLEX 40 mg
Solucion oral
HIERRO PROTEINSUCCINILATO`;

/** Inspirado en validación Ferplex: nombre comercial + principio sin etiqueta → activo vacío. */
export const OCR_FIXTURE_FERPLEX_LIKE = `FERPLEX
Ferroglicina heptahidrato
80 mg
30
comprimidos
CN 776773
SN
ABC123456789
Conservar por debajo de 25 C`;

/** Presentación en dos líneas y metadatos excluidos del nombre. */
export const OCR_FIXTURE_SPLIT_PACK = `GELORAL
Acido hialuronico
30
capsulas
PC 8470001234567
Lote
554433`;