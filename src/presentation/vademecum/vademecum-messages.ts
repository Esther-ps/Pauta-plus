const VADEMECUM_MESSAGES: Record<string, string> = {
  'cima.search_text_missing': 'Escribe un término de búsqueda.',
  'cima.not_found': 'No se encontró la ficha oficial de este medicamento.',
  'cima.unavailable':
    'CIMA-AEMPS no está disponible en este momento. Comprueba tu conexión e inténtalo más tarde.',
  'technical.unexpected': 'No se pudo completar la consulta. Inténtalo de nuevo.',
  'product.cima_duplicate': 'Este medicamento ya está en tu catálogo personal.',
  'product.cima_nregistro_invalid': 'El identificador del medicamento no es válido.',
  'consent.required': 'Necesitas dar tu consentimiento antes de guardar productos.',
  'product.name_missing': 'Indica un nombre para el producto.',
  'product.presentation_missing': 'Indica una presentación.',
};

export function vademecumMessageForCode(code: string): string {
  return VADEMECUM_MESSAGES[code] ?? 'No se pudo completar la acción.';
}