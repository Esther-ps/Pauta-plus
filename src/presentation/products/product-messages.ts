const PRODUCT_MESSAGES: Record<string, string> = {
  'product.name_missing': 'Indica un nombre para el producto.',
  'product.presentation_missing': 'Indica una presentación.',
  'product.type_invalid': 'El tipo seleccionado no es válido.',
  'product.not_found': 'No se encontró el producto.',
  'consent.required': 'Necesitas dar tu consentimiento antes de registrar productos.',
  'technical.unexpected': 'No se pudo completar la acción. Inténtalo de nuevo.',
};

export function productMessageForCode(code: string): string {
  return PRODUCT_MESSAGES[code] ?? 'No se pudo completar la acción.';
}