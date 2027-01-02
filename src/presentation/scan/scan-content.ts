export const SCAN_MEDICINE_LABEL = 'Escanear medicamento';

export const SCAN_FLOW_TITLE = 'Escanear envase';

export const SCAN_INTRO_PURPOSE =
  'Reconoceremos el texto y, cuando sea posible, el código de barras del envase para ayudarte a registrar el medicamento en tu catálogo personal.';

export const SCAN_INTRO_LOCAL_PROCESSING =
  'La imagen se procesa solo en este dispositivo y se descarta al repetir, cancelar, terminar el reconocimiento o cerrar este flujo.';

export const SCAN_INTRO_LIMITATIONS =
  'El reconocimiento puede fallar con fotos borrosas, reflejos o textos poco legibles. Revisa siempre los datos antes de guardar.';

export const SCAN_PRIVACY_LINK_LABEL = 'Información de privacidad';

export const SCAN_CAMERA_LABEL = 'Fotografiar envase';

export const SCAN_GALLERY_LABEL = 'Elegir de la galería';

export const SCAN_UNAVAILABLE_NOTICE =
  'El reconocimiento de envases solo está disponible en la app Android. Puedes buscar en el vademécum o registrar el medicamento manualmente.';

export const SCAN_CLOSE_LABEL = 'Cerrar';

export const SCAN_PREVIEW_TITLE = 'Vista previa';

export const SCAN_RETAKE_LABEL = 'Repetir foto';

export const SCAN_CANCEL_CAPTURE_LABEL = 'Cancelar';

export const SCAN_CONFIRM_PREVIEW_LABEL = 'Escanear envase';

export const SCAN_PROCESSING_LABEL = 'Reconociendo envase…';

export const SCAN_BARCODE_CN_CONFLICT_NOTICE =
  'El código de barras y el texto leído proponen códigos nacionales distintos. Elige un candidato para confirmar antes de buscar en CIMA.';

export const SCAN_BARCODE_CN_AMBIGUOUS_NOTICE =
  'Se detectaron varios códigos nacionales en los códigos de barras. Elige uno para confirmar antes de buscar en CIMA.';

export const SCAN_USE_OCR_NATIONAL_CODE_LABEL = 'Usar del texto leído';

export const SCAN_USE_BARCODE_NATIONAL_CODE_LABEL = 'Usar del código de barras';

/** Diagnóstico local (VITE_SCAN_EVALUATION_DIAG=true); no muestra contenido del código. */
export const SCAN_BARCODE_DIAG_TITLE = 'Diagnóstico de códigos (solo desarrollo)';

export const SCAN_BARCODE_DIAG_DETECTED = 'Data Matrix detectado';

export const SCAN_BARCODE_DIAG_DECODED = 'Data Matrix decodificado';

export const SCAN_BARCODE_DIAG_GS1 = 'GS1 interpretado';

export const SCAN_BARCODE_DIAG_NATIONAL_CODE = 'CN válido extraído';
export const SCAN_BARCODE_DIAG_DM_NATIONAL_CODE = 'CN desde Data Matrix';

export const SCAN_BARCODE_DIAG_AI_01 = 'AI 01 presente';

export const SCAN_BARCODE_DIAG_AI_712 = 'AI 712 presente';

export const SCAN_BARCODE_DIAG_NTIN_PREFIX = 'GTIN con prefijo NTIN 0847000';

export const SCAN_BARCODE_DIAG_CHECK_DIGIT = 'Dígito de control válido';

export const SCAN_BARCODE_DIAG_GS_SEPARATOR = 'Separador GS presente';

export const SCAN_BARCODE_DIAG_DISCARD = 'Motivo de descarte del CN';

export const SCAN_BARCODE_DIAG_DISCARD_LABEL = {
  not_discarded: 'no se descarta',
  not_decoded: 'sin payload',
  no_gs1: 'GS1 sin identificadores',
  no_product_ai: 'sin AI 01 ni 712',
  commercial_gtin: 'GTIN comercial sin NTIN ni 712',
  ntin_check_digit_invalid: 'dígito de control NTIN no válido',
  ai_712_check_digit_invalid: 'dígito de control del AI 712 no válido',
  ean13_check_digit_invalid: 'dígito de control EAN-13 no válido',
  gtin_check_digit_invalid: 'dígito de control GTIN no válido',
  gtin_length_invalid: 'longitud de GTIN no aplicable',
  ambiguous: 'varios CN',
} as const;

export const SCAN_BARCODE_DIAG_REGION_CROP = 'Reescaneo por recortes';

export const SCAN_REVIEW_TITLE = 'Revisa los datos leídos';

export const SCAN_REVIEW_LINES_LABEL = 'Líneas detectadas';

export const SCAN_FIELD_COMMERCIAL = 'Nombre comercial';

export const SCAN_FIELD_ACTIVE_INGREDIENT = 'Principio activo';

export const SCAN_FIELD_CONCENTRATION = 'Concentración';

export const SCAN_FIELD_PRESENTATION = 'Presentación';

export const SCAN_FIELD_NATIONAL_CODE = 'Código nacional';

export const SCAN_SEARCH_CIMA_LABEL = 'Buscar en CIMA-AEMPS';

export const SCAN_MANUAL_REGISTER_LABEL = 'Registrar manualmente';

export const SCAN_CIMA_RESULTS_TITLE = 'Coincidencias en CIMA-AEMPS';

export const SCAN_CIMA_RESULTS_HINT =
  'Elige la ficha que corresponda a tu envase. Ninguna fila queda seleccionada hasta que pulses una.';

export const SCAN_BACK_TO_REVIEW_LABEL = 'Volver a revisión';

export const SCAN_LOAD_MORE_CIMA_LABEL = 'Cargar más resultados';

export const SCAN_CIMA_SEARCHING_LABEL = 'Buscando coincidencias…';