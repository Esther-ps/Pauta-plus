import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { PautaLogo } from './PautaLogo.js';
import { PAUTA_MARK_SRC, PAUTA_WORDMARK_SRC } from './pauta-brand-assets.js';

describe('PautaLogo', () => {
  it('renderiza el isotipo desde el SVG de marca', () => {
    const html = renderToStaticMarkup(<PautaLogo variant="mark" />);
    expect(html).toContain(PAUTA_MARK_SRC);
    expect(html).toContain('alt="pauta+"');
  });

  it('renderiza isotipo y wordmark en la cabecera compacta', () => {
    const html = renderToStaticMarkup(<PautaLogo variant="compact" />);
    expect(html).toContain(PAUTA_MARK_SRC);
    expect(html).toContain(PAUTA_WORDMARK_SRC);
  });
});