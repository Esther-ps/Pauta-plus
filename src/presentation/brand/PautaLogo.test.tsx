import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { PautaLogo } from './PautaLogo.js';

describe('PautaLogo', () => {
  it('renderiza el isotipo', () => {
    const html = renderToStaticMarkup(<PautaLogo variant="mark" />);
    expect(html).toContain('aria-label="pauta+"');
  });

  it('renderiza la variante horizontal con wordmark', () => {
    const html = renderToStaticMarkup(<PautaLogo variant="horizontal" />);
    expect(html).toContain('pauta');
    expect(html).toContain('<svg');
  });
});