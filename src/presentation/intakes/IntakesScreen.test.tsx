/// <reference lib="dom" />
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import type { IntakesScreenProps } from './IntakesScreen.js';
import {
  IntakesScreen,
  PendingIntakePostponeActions,
  PostponedReminderNotice,
} from './IntakesScreen.js';

function renderScreen(overrides: Partial<IntakesScreenProps> = {}) {
  const props: IntakesScreenProps = {
    onBack: vi.fn(),
    onFindDaily: vi.fn(async () => ({ ok: true as const, value: [] })),
    onFindHistory: vi.fn(async () => ({ ok: true as const, value: [] })),
    onFindSummary: vi.fn(async () => ({ ok: true as const, value: { fromDate: '2026-03-02', throughDate: '2026-03-02', taken: 0, skipped: 0, pending: 0, unrecorded: 0, evaluable: 0, completionPercent: null } })),
    onRecord: vi.fn(),
    onCorrect: vi.fn(),
    onFindProducts: vi.fn(async () => ({ ok: true as const, value: [] })),
    ...overrides,
  };
  return { html: renderToStaticMarkup(<IntakesScreen {...props} />), props };
}

describe('IntakesScreen', () => {
  it('presenta el panel, filtros y resúmenes para los tres periodos', () => {
    const { html } = renderScreen({ reminder: { occurrence: null, notice: 'Recordatorio ficticio abierto.' } });
    expect(html).toContain('Panel diario');
    expect(html).toContain('Tomas del día');
    expect(html).toContain('Resumen visual');
    expect(html).toContain('Semana');
    expect(html).toContain('Mes');
    expect(html).toContain('Historial');
    expect(html).toContain('Producto (opcional)');
    expect(html).toContain('Recordatorio ficticio abierto.');
    expect(html).toContain('No hay tomas planificadas para este día.');
  });

  it('mantiene una única leyenda de historial vacío y ofrece controles de fecha', () => {
    const { html } = renderScreen();
    expect((html.match(/Sin resultados para esos filtros\./g) ?? [])).toHaveLength(1);
    expect(html).toContain('aria-label="Fecha del panel"');
    expect((html.match(/type="date"/g) ?? [])).toHaveLength(3);
  });

  it('ofrece posponer en Android con intervalos fijos', () => {
    const html = renderToStaticMarkup(
      <PendingIntakePostponeActions busy={false} reminderPostponeAvailable onPostpone={vi.fn()} />,
    );
    expect(html).toContain('Posponer aviso');
    expect(html).toContain('5 min');
    expect(html).toContain('30 min');
    expect(html).toContain('Intervalos para posponer el aviso');
  });

  it('oculta posponer fuera de Android', () => {
    const html = renderToStaticMarkup(
      <PendingIntakePostponeActions busy={false} reminderPostponeAvailable={false} onPostpone={vi.fn()} />,
    );
    expect(html).not.toContain('Posponer aviso');
  });

  it('muestra la hora del aviso aplazado en formato legible', () => {
    const html = renderToStaticMarkup(<PostponedReminderNotice postponedUntil="2026-03-02T08:30:00.000Z" />);
    expect(html).toContain('Aviso aplazado hasta:');
    expect(html).toContain('dateTime="2026-03-02T08:30:00.000Z"');
  });
});
