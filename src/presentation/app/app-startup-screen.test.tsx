import { readFileSync } from 'node:fs';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { PAUTA_DAILY_TAGLINE } from '../brand/brand-content.js';
import { PAUTA_LOGO_STACKED_SRC, PAUTA_MARK_SRC } from '../brand/pauta-brand-assets.js';
import { AppStartupScreen } from './AppStartupScreen.js';

describe('AppStartupScreen', () => {
  it('muestra el logotipo completo y la frase sobre el lienzo', () => {
    const html = renderToStaticMarkup(<AppStartupScreen />);
    expect(html).toContain(PAUTA_MARK_SRC);
    expect(html).toContain(PAUTA_DAILY_TAGLINE);
    expect(html).toContain('bg-base-200');
    expect(html).toContain('pauta-screen-header');
    expect(html).toContain('pauta-text-screen-title');
    expect(html).toContain('text-primary');
    expect(html).toContain('>+</span>');
    expect(html).toContain('pauta-text-canvas');
    expect(html).not.toContain(PAUTA_LOGO_STACKED_SRC);
  });

  it('sustituye la espera de main y de AppRoot, y conserva el fallo del almacén', () => {
    const main = readFileSync('src/main.tsx', 'utf8');
    const appRoot = readFileSync('src/presentation/app/AppRoot.tsx', 'utf8');
    expect(main).toContain('AppStartupScreen');
    expect(appRoot).toContain('AppStartupScreen');
    expect(main).not.toContain('Cargando…');
    expect(appRoot).not.toContain('Cargando…');
    expect(main).toContain('role="alert"');
  });
});
