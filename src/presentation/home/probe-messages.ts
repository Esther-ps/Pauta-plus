export const PROBE_UI_CODES = [
  'notification.permission_denied',
  'notification.unavailable',
  'notification.missing',
  'technical.unexpected',
] as const;

export type ProbeErrorCode = (typeof PROBE_UI_CODES)[number];

export const PROBE_STATUS_MESSAGES = {
  idle: '',
  scheduled: 'Notificación de prueba programada. Debería mostrarse en unos segundos.',
  cancelled: 'Notificación de prueba cancelada.',
  failed: '',
} as const;

export const PROBE_ERROR_MESSAGES: Record<ProbeErrorCode, string> = {
  'notification.permission_denied':
    'Sin permiso de notificaciones. Actívalo en los ajustes del dispositivo o del emulador.',
  'notification.unavailable':
    'Las notificaciones locales solo están disponibles en la app Android. Usa el emulador o un dispositivo.',
  'notification.missing': 'No hay ninguna notificación de prueba pendiente que cancelar.',
  'technical.unexpected':
    'No se pudo completar la acción. Comprueba el entorno nativo e inténtalo de nuevo.',
};

export function probeMessageForCode(code: string): string {
  if ((PROBE_UI_CODES as readonly string[]).includes(code)) {
    return PROBE_ERROR_MESSAGES[code as ProbeErrorCode];
  }
  return PROBE_ERROR_MESSAGES['technical.unexpected'];
}