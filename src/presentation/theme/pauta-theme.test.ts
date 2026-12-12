import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { PAUTA_PALETTE } from './pauta-palette.js';

describe('tema pauta', () => {
  const themeCss = readFileSync('src/presentation/theme/pauta-daisyui.css', 'utf8');
  const indexHtml = readFileSync('index.html', 'utf8');

  it('centraliza la paleta acordada en el tema daisyUI', () => {
    expect(themeCss).toContain(`name: 'pauta'`);
    expect(themeCss).toContain('prefersdark: false');
    expect(themeCss).toContain(PAUTA_PALETTE.primary.toLowerCase());
    expect(themeCss).toContain(PAUTA_PALETTE.secondary.toLowerCase());
    expect(themeCss).toContain(PAUTA_PALETTE.positive.toLowerCase());
    expect(themeCss).toContain(PAUTA_PALETTE.softGreen.toLowerCase());
    expect(themeCss).toContain(PAUTA_PALETTE.background.toLowerCase());
    expect(themeCss).toContain(PAUTA_PALETTE.text.toLowerCase());
    expect(themeCss).toContain('--color-error');
    expect(themeCss).toContain('--color-success');
  });

  it('fija el tema claro en el documento', () => {
    expect(indexHtml).toContain(`data-theme="${PAUTA_PALETTE.themeName}"`);
    expect(indexHtml).toContain('/favicon.svg');
  });
});