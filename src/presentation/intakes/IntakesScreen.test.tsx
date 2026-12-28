/// <reference lib="dom" />
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import type { IntakesScreenProps } from './IntakesScreen.js';
import { assembleMedicationReport } from '../../domain/intakes/medication-report.js';
import {
  IntakesScreen,
  intakePanelErrorMessage,
  MedicationReportPreviewModal,
  PendingIntakePostponeActions,
  PostponedReminderNotice,
} from './IntakesScreen.js';
import { MEDICATION_REPORT_DISCLAIMER, MEDICATION_REPORT_EMPTY_HISTORY } from './intake-report-content.js';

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
  it('presenta Hoy sin resumen visual ni llamadas a resúmenes', () => {
    const { html, props } = renderScreen({
      panel: 'today',
      reminder: { occurrence: null, notice: 'Recordatorio ficticio abierto.' },
    });
    expect(html).toContain('Hoy');
    expect(html).toContain('Tomas del día');
    expect(html).not.toContain('Resumen visual');
    expect(html).toContain('Recordatorio ficticio abierto.');
    expect(html).toContain('No hay tomas planificadas para este día.');
    expect(props.onFindSummary).not.toHaveBeenCalled();
  });

  it('muestra resumen visual solo en Historial', () => {
    const { html } = renderScreen({ panel: 'history' });
    expect(html).toContain('Resumen visual');
    expect(html).toContain('Semana');
    expect(html).toContain('Mes');
    expect(html).toContain('Historial');
    expect(html).toContain('Producto (opcional)');
  });

  it('mantiene una única leyenda de historial vacío y ofrece controles de fecha', () => {
    const { html } = renderScreen({ panel: 'all' });
    expect((html.match(/Sin resultados para esos filtros\./g) ?? [])).toHaveLength(1);
    expect(html).toContain('aria-label="Fecha del panel"');
    expect((html.match(/data-testid="civil-date-field"/g) ?? [])).toHaveLength(3);
    expect(html).not.toContain('type="date"');
    expect(html).not.toContain('datetime-local');
  });

  it('muestra exportar informe PDF cuando el callback está disponible', () => {
    const { html } = renderScreen({ onBuildMedicationReport: vi.fn() });
    expect(html).toContain('Exportar informe PDF');
  });

  it('traduce consent.required y report.range_too_long para el panel', () => {
    expect(intakePanelErrorMessage('consent.required')).toContain('consentimiento');
    expect(intakePanelErrorMessage('report.range_too_long')).toContain('366');
  });

  it('explica que el navegador no aplaza el aviso', () => {
    const message = intakePanelErrorMessage('notification.unavailable');
    expect(message).toContain('navegador');
    expect(message).not.toMatch(/solo está disponible en la app Android/i);
    expect(message).not.toMatch(/solo existe en Android/i);
  });

  it('muestra la vista previa con aviso y acciones web o Android', () => {
    const summary = {
      fromDate: '2026-03-01',
      throughDate: '2026-03-05',
      taken: 2,
      skipped: 0,
      pending: 0,
      unrecorded: 1,
      evaluable: 3,
      completionPercent: 67,
    };
    const report = assembleMedicationReport({
      generatedAt: '2026-03-15T10:00:00.000Z',
      fromDate: '2026-03-01',
      throughDate: '2026-03-05',
      summary,
      scheduleSections: [],
      history: [],
    });
    const web = renderToStaticMarkup(
      <MedicationReportPreviewModal
        report={report}
        reportBusy={false}
        canDownload
        canSave={false}
        canShare={false}
        onClose={vi.fn()}
        onDownload={vi.fn()}
        onSave={vi.fn()}
        onShare={vi.fn()}
      />,
    );
    expect(web).toContain('Vista previa del informe');
    expect(web).toContain(MEDICATION_REPORT_DISCLAIMER);
    expect(web).toContain(MEDICATION_REPORT_EMPTY_HISTORY);
    expect(web).toContain('Descargar PDF');
    expect(web).not.toContain('Guardar PDF');

    const android = renderToStaticMarkup(
      <MedicationReportPreviewModal
        report={report}
        reportBusy={false}
        canDownload={false}
        canSave
        canShare
        onClose={vi.fn()}
        onDownload={vi.fn()}
        onSave={vi.fn()}
        onShare={vi.fn()}
      />,
    );
    expect(android).toContain('Guardar PDF');
    expect(android).toContain('Compartir PDF');
  });

  it('ofrece posponer con intervalos fijos cuando el aviso está disponible', () => {
    const html = renderToStaticMarkup(
      <PendingIntakePostponeActions busy={false} reminderPostponeAvailable onPostpone={vi.fn()} />,
    );
    expect(html).toContain('Posponer aviso');
    expect(html).toContain('5 min');
    expect(html).toContain('30 min');
    expect(html).toContain('Intervalos para posponer el aviso');
  });

  it('oculta posponer cuando el aviso no está disponible', () => {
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
