import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

describe('cabecera del shell', () => {
  it('muestra el logotipo compacto en Medicación y Pautas sin duplicar la marca', () => {
    const appRoot = readFileSync('src/presentation/app/AppRoot.tsx', 'utf8');
    const products = readFileSync('src/presentation/products/ProductsScreen.tsx', 'utf8');
    const schedules = readFileSync('src/presentation/schedules/SchedulesScreen.tsx', 'utf8');

    expect(appRoot).toContain('header={<AppHeader compactLogo />}');
    expect(appRoot).not.toContain('showHeaderLogo');
    expect(appRoot).toContain("if (screen === 'medication')");
    expect(appRoot).toContain("if (screen === 'schedules')");
    expect(products).toContain('pauta-text-screen-title');
    expect(products).not.toContain('PautaLogo');
    expect(schedules).toContain('>Pautas</h1>');
    expect(schedules).toContain('Volver a medicación');
    expect(schedules).not.toContain('PautaLogo');
  });
});
