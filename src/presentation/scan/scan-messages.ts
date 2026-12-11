const SCAN_MESSAGES: Record<string, string> = {
  'scan.permission_denied':
    'No se pudo acceder a la cámara o a la galería. Puedes registrar el medicamento manualmente.',
  'scan.unavailable':
    'El reconocimiento de envases no está disponible en este dispositivo. Usa el vademécum o el registro manual.',
  'scan.text_missing':
    'No se detectó texto legible en la imagen. Repite la foto o registra el medicamento manualmente.',
  'cima.search_text_missing':
    'Añade un nombre, principio activo o código nacional de seis dígitos antes de buscar en CIMA-AEMPS.',
  'cima.unavailable':
    'CIMA-AEMPS no está disponible. Revisa tu conexión o continúa con el registro manual.',
  'cima.not_found': 'No se encontraron coincidencias en CIMA-AEMPS para estos datos.',
  'consent.required': 'Necesitas dar tu consentimiento antes de escanear un envase.',
  'technical.unexpected': 'No se pudo completar el escaneo. Inténtalo de nuevo.',
};

export function scanMessageForCode(code: string): string {
  return SCAN_MESSAGES[code] ?? 'No se pudo completar el escaneo.';
}