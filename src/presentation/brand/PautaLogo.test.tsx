import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { PautaLogo } from './PautaLogo.js';
import { PAUTA_BRAND_COLORS } from './brand-colors.js';

describe('PautaLogo', () => {
  it('renderiza el isotipo p+ en tile verde', () => {
    const html = renderToStaticMarkup(<PautaLogo variant="mark" />);
    expect(html).toContain('aria-label="pauta+"');
    expect(html).toContain(PAUTA_BRAND_COLORS.hospital);
    expect(html).not.toContain('M12 44c8-18');
  });

  it('renderiza el wordmark minimalista en horizontal', () => {
    const html = renderToStaticMarkup(<PautaLogo variant="horizontal" />);
    expect(html).toContain('pauta');
    expect(html).toContain(PAUTA_BRAND_COLORS.hospital);
    expect(html).toContain(PAUTA_BRAND_COLORS.positive);
  });
});