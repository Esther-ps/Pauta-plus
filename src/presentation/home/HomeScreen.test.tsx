import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { HomeScreen } from './HomeScreen.js';
import { APP_NAME, APP_TAGLINE, OPEN_VADEMECUM_LABEL } from './home-content.js';

describe('HomeScreen', () => {
  it('muestra el nombre, el lema y navegación sin herramientas de prueba', () => {
    const html = renderToStaticMarkup(<HomeScreen />);

    expect(html).toContain(APP_NAME);
    expect(html).toContain(APP_TAGLINE);
    expect(html).not.toContain('notificación de prueba');
    expect(html).not.toMatch(/<input\b/);
    expect(html).not.toMatch(/<textarea\b/);
  });

  it('muestra la acción de productos cuando se proporciona el callback', () => {
    const html = renderToStaticMarkup(
      <HomeScreen onOpenProducts={() => undefined} />,
    );

    expect(html).toContain('Medicamentos y suplementos');
  });

  it('muestra el vademécum cuando se proporciona el callback', () => {
    const html = renderToStaticMarkup(
      <HomeScreen onOpenVademecum={() => undefined} />,
    );

    expect(html).toContain(OPEN_VADEMECUM_LABEL);
  });
});