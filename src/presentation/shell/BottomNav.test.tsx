import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { BottomNav } from './BottomNav.js';

describe('BottomNav', () => {
  it('marca la pestaña activa sin estilos btn-ghost que oscurecen la fila', () => {
    const html = renderToStaticMarkup(
      <BottomNav active="settings" onSelect={() => {}} />,
    );

    expect(html).toContain('pauta-bottom-nav-item');
    expect(html).not.toContain('btn-ghost');
    expect(html).toContain('data-active="true"');
    expect(html).toContain('pauta-bottom-nav-label');
    expect(html).toContain('Ajustes');
  });
});