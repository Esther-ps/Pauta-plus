import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { PautaLogo } from './PautaLogo.js';
import {
  PAUTA_LOGO_HORIZONTAL_SRC,
  PAUTA_LOGO_STACKED_SRC,
  PAUTA_MARK_SRC,
} from './pauta-brand-assets.js';

describe('PautaLogo', () => {
  it('renderiza el isotipo desde el SVG de marca', () => {
    const html = renderToStaticMarkup(<PautaLogo variant="mark" />);
    expect(html).toContain(PAUTA_MARK_SRC);
  });

  it('renderiza el lockup horizontal canónico en cabecera', () => {
    const html = renderToStaticMarkup(<PautaLogo variant="compact" />);
    expect(html).toContain(PAUTA_LOGO_HORIZONTAL_SRC);
  });

  it('renderiza el lockup apilado en bienvenida', () => {
    const html = renderToStaticMarkup(<PautaLogo variant="stacked" />);
    expect(html).toContain(PAUTA_LOGO_STACKED_SRC);
  });
});