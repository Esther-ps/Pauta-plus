import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { PAUTA_PALETTE } from './pauta-palette.js';

describe('tema pauta', () => {
  const themeCss = readFileSync('src/presentation/theme/pauta-daisyui.css', 'utf8');
  const tokensCss = readFileSync('src/presentation/theme/pauta-design-tokens.css', 'utf8');
  const indexHtml = readFileSync('index.html', 'utf8');

  it('centraliza la paleta acordada en el tema daisyUI', () => {
    expect(themeCss).toContain(`name: 'pauta'`);
    expect(themeCss).toContain('prefersdark: true');
    expect(themeCss).toContain(PAUTA_PALETTE.primary.toLowerCase());
    expect(themeCss).toContain(PAUTA_PALETTE.secondary.toLowerCase());
    expect(themeCss).toContain(PAUTA_PALETTE.positive.toLowerCase());
    expect(themeCss).toContain(PAUTA_PALETTE.softGreen.toLowerCase());
    expect(themeCss).toContain(PAUTA_PALETTE.background.toLowerCase());
    expect(themeCss).toContain(PAUTA_PALETTE.text.toLowerCase());
    expect(themeCss).toContain('--color-error');
    expect(themeCss).toContain('--color-success');
  });

  it('fija el tema pauta en el documento', () => {
    expect(indexHtml).toContain(`data-theme="${PAUTA_PALETTE.themeName}"`);
    expect(indexHtml).toContain('/favicon.svg');
    expect(indexHtml).toContain('theme-color" content="#070F1F"');
  });

  it('alinea desplegables nativos de fecha y hora con campos blancos y acento ámbar', () => {
    expect(tokensCss).toContain('color-scheme: light');
    expect(tokensCss).toContain('accent-color: var(--color-primary)');
    expect(tokensCss).toContain("type='datetime-local'");
  });
});