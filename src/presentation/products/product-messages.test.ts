import { describe, expect, it } from 'vitest';
import { REGISTER_PURPOSE_NOTICE } from './product-content.js';
import { productMessageForCode } from './product-messages.js';

describe('product messages', () => {
  it('mapea códigos conocidos sin repetir datos del formulario', () => {
    expect(productMessageForCode('product.name_missing')).not.toContain('Ibuprofeno');
    expect(productMessageForCode('technical.unexpected')).toBe(
      'No se pudo completar la acción. Inténtalo de nuevo.',
    );
  });

  it('el aviso de alta comunica finalidad y permanencia local', () => {
    expect(REGISTER_PURPOSE_NOTICE).toMatch(/organizar/i);
    expect(REGISTER_PURPOSE_NOTICE).toMatch(/dispositivo/i);
  });
});