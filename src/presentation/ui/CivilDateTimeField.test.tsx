/// <reference lib="dom" />

import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { CivilDateTimeField } from './CivilDateTimeField.js';

describe('CivilDateTimeField', () => {
  it('muestra placeholder civil y calendario', () => {
    const html = renderToStaticMarkup(
      <CivilDateTimeField value="19/12/26, 14:30" onChange={() => undefined} aria-label="Fecha y hora" />,
    );
    expect(html).toContain('data-testid="civil-datetime-input"');
    expect(html).toContain('placeholder="DD/MM/AA, HH:mm"');
    expect(html).toContain('Abrir calendario');
    expect(html).not.toContain('datetime-local');
  });
});