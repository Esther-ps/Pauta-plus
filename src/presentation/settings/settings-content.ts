export const SETTINGS_TITLE = 'Ajustes';

export const OPEN_PRIVACY_INFO_LABEL = 'Consultar información de privacidad';

export const WITHDRAW_CONSENT_LABEL = 'Retirar el consentimiento';

export const WITHDRAW_CONSENT_HELP =
  'Se cancelarán los recordatorios de pauta. Dejarás de poder registrar productos nuevos hasta que vuelvas a consentir o borres los datos locales.';

export const WIPE_DATA_LABEL = 'Borrar todos los datos locales';

export const WIPE_DATA_HELP =
  'Se eliminarán los productos, las pautas y la constancia del consentimiento de este dispositivo. También se cancelarán los recordatorios de pauta. Esta acción no se puede deshacer desde la app.';

export const WIPE_CONFIRM_MESSAGE =
  '¿Borrar todos los datos de pauta+ en este dispositivo? Se eliminarán los productos, las pautas y la constancia del consentimiento.';

export const BACK_HOME_LABEL = 'Volver al inicio';

export const SETTINGS_SCAN_TELEMETRY_TITLE = 'Métricas técnicas del escaneo';

export const SETTINGS_SCAN_TELEMETRY_HELP =
  'Opcional e independiente del consentimiento de privacidad. Si está activo, Android puede enviar a PostHog (Unión Europea) el inicio del escaneo, el resultado técnico de cada intento y el cierre de la sesión: duración del reconocimiento, campos del borrador con texto sobre cinco, cámara o galería, número de intento y códigos técnicos de fallo. No forman parte de ese envío el texto leído, los nombres, las imágenes, las pautas ni los datos del catálogo. Retirarlo aquí no limita el catálogo, las pautas, el panel, CIMA, el reconocimiento ni los recordatorios.';

export const SETTINGS_SCAN_TELEMETRY_TOGGLE = 'Enviar métricas técnicas del escaneo';

export const SETTINGS_SCAN_EVALUATION_IMAGE_TITLE = 'Imágenes de evaluación del escaneo';

export const SETTINGS_SCAN_EVALUATION_IMAGE_HELP =
  'Solo entornos de evaluación con fotos de prueba sin datos personales. Requiere build con VITE_SCAN_EVALUATION_IMAGES, PostHog EU configurado y métricas técnicas del escaneo activas. Envía una JPEG re-encodada por intento para inspección en PostHog enlazada al attemptId; no incluye texto OCR.';

export const SETTINGS_SCAN_EVALUATION_IMAGE_TOGGLE = 'Compartir imágenes de evaluación del escaneo';
