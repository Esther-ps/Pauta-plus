import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { AppShell } from './AppShell.js';

describe('AppShell', () => {
  it('fija la altura de viewport y delega el scroll al panel central', () => {
    const html = renderToStaticMarkup(
      <AppShell activeTab="today" onSelectTab={() => undefined} header={<header>cabecera</header>}>
        <main>contenido</main>
      </AppShell>,
    );
    expect(html).toContain('h-dvh');
    expect(html).toContain('overflow-hidden');
    expect(html).toContain('id="app-shell-main"');
    expect(html).toContain('overflow-y-auto');
    expect(html).toContain('shrink-0');
  });
});