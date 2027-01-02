export { PRIVACY_PURPOSE_VERSION } from '../../application/consent/privacy-purpose.js';

export const PRIVACY_TITLE = 'Privacidad y finalidad';

export const PRIVACY_INTRO =
  'pauta+ te ayuda a organizar tu medicación y suplementación de forma personal. Los datos que registres se guardan solo en este dispositivo.';

export const PRIVACY_INTAKES =
  'El panel muestra las tomas previstas y te permite indicar si las realizaste o las omitiste. Guardamos el horario previsto, el estado y la hora real de las tomas realizadas para mostrar tu historial y los resúmenes de seguimiento.';

export const PRIVACY_RIGHTS =
  'Puedes consultar, editar y eliminar tus datos desde la aplicación. La desactivación de un producto no borra su registro hasta que lo elimines.';

export const PRIVACY_REMINDERS =
  'Si permites las notificaciones, este dispositivo te avisa a las horas de tus pautas. El aviso es genérico también en la pantalla de bloqueo. Al abrirlo puedes consultar el nombre, la dosis y su unidad dentro de pauta+. Puedes gestionar los avisos en Ajustes y en los permisos de Android.';

export const PRIVACY_CONSENT_LABEL = 'Acepto y quiero continuar';
export const PRIVACY_OPEN_SETTINGS_LABEL = 'Abrir Ajustes';
export const PRIVACY_BACK_TO_SETTINGS_LABEL = 'Volver a Ajustes';

export const PRIVACY_NOTE =
  'Esta información no sustituye asesoramiento médico ni legal. El consentimiento facilita el tratamiento local de tus datos personales.';

export const PRIVACY_SCAN_TELEMETRY_TITLE = 'Métricas técnicas del escaneo';

export const PRIVACY_SCAN_TELEMETRY_BODY =
  'El envío de métricas del reconocimiento del envase es opcional, está desactivado hasta que lo actives y es independiente del consentimiento para guardar tu medicación en este dispositivo. Si lo activas, el envío puede hacerse desde Android y desde iOS a PostHog, con alojamiento en la Unión Europea, para valorar si el reconocimiento termina y cuántos campos del borrador traen texto. Puedes retirarlo en Ajustes. Retirarlo deja el catálogo, las pautas, el panel, CIMA, el reconocimiento y los recordatorios como estaban.';

export const PRIVACY_SCAN_TELEMETRY_PROPERTIES =
  'Esas métricas pueden incluir el inicio de la sesión de escaneo, cada intento fallido con un código técnico (permiso, indisponible, sin texto, consentimiento de datos locales o error inesperado) y, cuando hubo reconocimiento sobre una foto, un identificador aleatorio del intento junto con medidas técnicas de la imagen (nitidez, luminosidad, contraste, sobreexposición, dimensiones, tamaño del fichero y líneas de texto detectadas), cada intento que llega a revisión (duración del reconocimiento, campos con texto sobre cinco, cámara o galería y número de intento, con las mismas medidas de imagen cuando aplica) y un cierre de sesión con el número de intentos y, si aplica, el último código técnico. Quedan fuera el texto leído, los nombres de medicamentos, las imágenes, las pautas y cualquier identificador de persona.';

export const PRIVACY_SCAN_TELEMETRY_TOGGLE = 'Enviar métricas técnicas del escaneo';

export const PRIVACY_SCAN_EVALUATION_IMAGE_TITLE = 'Imágenes de evaluación del escaneo';

export const PRIVACY_SCAN_EVALUATION_IMAGE_BODY =
  'Solo para entornos de evaluación con fotografías de prueba sin datos personales. Es opcional, independiente de las métricas técnicas y del consentimiento de privacidad local, y requiere además tener activadas las métricas técnicas del escaneo. Si lo activas, Android puede enviar a PostHog (Unión Europea) una fotografía re-encodada del intento, enlazada por un identificador aleatorio del intento, para inspección visual junto a los códigos técnicos. No se envía el texto leído ni los nombres del borrador. Puedes retirarlo en Ajustes sin desactivar las métricas técnicas si no quieres.';

export const PRIVACY_SCAN_EVALUATION_IMAGE_PROPERTIES =
  'El envío incluye el identificador del intento, un resultado técnico (éxito o fallo), el código de error si aplica, cámara o galería cuando corresponda y una imagen JPEG sin metadatos EXIF en un data URL que PostHog puede mostrar para revisión. El modo solo se activa si el build incluye la variable VITE_SCAN_EVALUATION_IMAGES.';

export const PRIVACY_SCAN_EVALUATION_IMAGE_TOGGLE = 'Compartir imágenes de evaluación del escaneo';
