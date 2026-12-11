import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { HomeScreen } from './HomeScreen.js';
import { APP_NAME, APP_TAGLINE, OPEN_VADEMECUM_LABEL } from './home-content.js';

const noopAction = async () => ({ ok: true as const, value: { id: 1 } });

describe('HomeScreen', () => {
  it('muestra el nombre, el lema y las dos acciones sin campo de texto', () => {
    const html = renderToStaticMarkup(
      <HomeScreen onScheduleProbe={noopAction} onCancelProbe={noopAction} />,
    );

    expect(html).toContain(APP_NAME);
    expect(html).toContain(APP_TAGLINE);
    expect(html).toContain('Programar notificación de prueba');
    expect(html).toContain('Cancelar notificación de prueba');
    expect(html).not.toMatch(/<input\b/);
    expect(html).not.toMatch(/<textarea\b/);
  });

  it('muestra la acción de productos cuando se proporciona el callback', () => {
    const html = renderToStaticMarkup(
      <HomeScreen
        onScheduleProbe={noopAction}
        onCancelProbe={noopAction}
        onOpenProducts={() => undefined}
      />,
    );

    expect(html).toContain('Medicamentos y suplementos');
  });

  it('muestra el vademécum cuando se proporciona el callback', () => {
    const html = renderToStaticMarkup(
      <HomeScreen
        onScheduleProbe={noopAction}
        onCancelProbe={noopAction}
        onOpenVademecum={() => undefined}
      />,
    );

    expect(html).toContain(OPEN_VADEMECUM_LABEL);
  });
});