/// <reference lib="dom" />
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import type { IntakesScreenProps } from './IntakesScreen.js';
import { IntakesScreen } from './IntakesScreen.js';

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
});
