import { describe, expect, it, vi } from 'vitest';
import { assembleMedicationReport } from '../../domain/intakes/medication-report.js';
import type { MedicationReportRenderer } from '../../domain/reports/medication-report-renderer.js';
import { medicationReportPdfFilename, renderMedicationReportPdf } from './render-medication-report-pdf.js';

function emptySummary() {
  return {
    fromDate: '2026-03-01',
    throughDate: '2026-03-31',
    taken: 0,
    skipped: 0,
    pending: 0,
    unrecorded: 0,
    evaluable: 0,
    completionPercent: null,
  };
}

describe('renderMedicationReportPdf', () => {
  it('delega en el renderer y devuelve los bytes', async () => {
    const bytes = new Uint8Array([0x25, 0x50, 0x44, 0x46]);
    const renderer: MedicationReportRenderer = {
      render: vi.fn(async () => bytes),
    };
    const report = assembleMedicationReport({
      generatedAt: '2026-03-01T12:00:00.000Z',
      fromDate: '2026-03-01',
      throughDate: '2026-03-05',
      summary: emptySummary(),
      scheduleSections: [],
      history: [],
    });
    const result = await renderMedicationReportPdf({ renderer }, report);
    expect(result).toEqual({ ok: true, value: bytes });
    expect(renderer.render).toHaveBeenCalledWith(report);
  });

  it('devuelve error técnico si el renderer falla', async () => {
    const renderer: MedicationReportRenderer = {
      render: vi.fn(async () => {
        throw new Error('render failed');
      }),
    };
    const report = assembleMedicationReport({
      generatedAt: '2026-03-01T12:00:00.000Z',
      fromDate: '2026-03-01',
      throughDate: '2026-03-05',
      summary: emptySummary(),
      scheduleSections: [],
      history: [],
    });
    const result = await renderMedicationReportPdf({ renderer }, report);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.kind).toBe('TECHNICAL');
  });
});

describe('medicationReportPdfFilename', () => {
  it('usa la fecha civil local del informe', () => {
    expect(medicationReportPdfFilename('2026-03-15T10:00:00.000Z')).toMatch(/^informe-pauta-plus-\d{4}-\d{2}-\d{2}\.pdf$/);
  });
});