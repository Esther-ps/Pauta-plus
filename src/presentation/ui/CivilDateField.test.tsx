/// <reference lib="dom" />

import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { assessCivilDateDraft } from '../../shared/civil-date-input.js';
import { CivilDateField } from './CivilDateField.js';

describe('CivilDateField', () => {
  it('muestra DD/MM/AA y evita input type="date"', () => {
    const html = renderToStaticMarkup(
      <CivilDateField value="2026-12-19" onChange={() => undefined} aria-label="Fecha de prueba" />,
    );
    expect(html).toContain('data-testid="civil-date-input"');
    expect(html).toContain('value="19/12/26"');
    expect(html).toContain('placeholder="DD/MM/AA"');
    expect(html).not.toContain('type="date"');
    expect(html).toContain('Abrir calendario');
    expect(html).toContain('Calendario');
  });

  it('expone mensajes de error para entradas inválidas', () => {
    const invalid = assessCivilDateDraft('99/99/99', { required: true });
    expect(invalid.valid).toBe(false);
    if (!invalid.valid) {
      expect(invalid.error).toBeTruthy();
    }
  });
});