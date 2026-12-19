import { describe, expect, it } from 'vitest';
import { intakeSummaryPlannedCount } from '../../domain/intakes/intake-summary.js';
import { assembleMedicationReport } from '../../domain/intakes/medication-report.js';
import type { Intake } from '../../domain/intakes/intake.js';
import { createJsPdfMedicationReportRenderer } from './jspdf-medication-report-renderer.js';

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

describe('createJsPdfMedicationReportRenderer', () => {
  it('cuenta tomas previstas sin duplicar vencidas sin registrar', () => {
    const summary = {
      fromDate: '2026-03-01',
      throughDate: '2026-03-01',
      taken: 1,
      skipped: 1,
      pending: 2,
      unrecorded: 1,
      evaluable: 3,
      completionPercent: 33,
    };
    expect(intakeSummaryPlannedCount(summary)).toBe(4);
  });

  it('genera un PDF con secciones clave y caracteres españoles', async () => {
    const renderer = createJsPdfMedicationReportRenderer();
    const report = assembleMedicationReport({
      generatedAt: '2026-03-15T10:00:00.000Z',
      fromDate: '2026-03-01',
      throughDate: '2026-03-05',
      summary: emptySummary(),
      scheduleSections: [],
      history: [
        {
          scheduleId: 's1',
          plannedDate: '2026-03-02',
          plannedTime: '08:00',
          occurrenceSeq: 0,
          plannedAt: '2026-03-02T08:00:00.000Z',
          actualAt: null,
          status: 'taken',
          productId: 'p1',
          productName: 'Ibuprofeno 400 mg — ácido',
          doseAmount: '1',
          doseUnit: 'comprimido',
          intakeOrigin: 'scheduled',
          scheduleKindAtRecord: 'continuous',
        } satisfies Intake,
      ],
    });
    const bytes = await renderer.render(report);
    expect(bytes.byteLength).toBeGreaterThan(500);
    const text = new TextDecoder('latin1').decode(bytes);
    expect(text).toContain('Informe');
    expect(text).toContain('Ibuprofeno');
    expect(text).toContain('pauta');
  });

  it('produce al menos dos páginas con historial largo', async () => {
    const renderer = createJsPdfMedicationReportRenderer();
    const history: Intake[] = [];
    for (let offset = 0; offset < 40; offset += 1) {
      const civil = new Date('2026-01-01T12:00:00Z');
      civil.setUTCDate(civil.getUTCDate() + offset);
      const date = civil.toISOString().slice(0, 10);
      history.push({
        scheduleId: `s-${offset}`,
        plannedDate: date,
        plannedTime: '09:00',
        occurrenceSeq: 0,
        plannedAt: `${date}T09:00:00.000Z`,
        actualAt: null,
        status: 'taken',
        productId: 'p1',
        productName: `Producto de prueba ${offset} con nombre largo para validar saltos`,
        doseAmount: '1',
        doseUnit: 'unidad',
        intakeOrigin: 'scheduled',
        scheduleKindAtRecord: 'continuous',
      });
    }
    const report = assembleMedicationReport({
      generatedAt: '2026-02-15T10:00:00.000Z',
      fromDate: '2026-01-01',
      throughDate: '2026-02-10',
      summary: { ...emptySummary(), taken: 40, evaluable: 40, completionPercent: 100 },
      scheduleSections: [],
      history,
    });
    const small = await renderer.render(
      assembleMedicationReport({
        generatedAt: '2026-02-15T10:00:00.000Z',
        fromDate: '2026-01-01',
        throughDate: '2026-01-01',
        summary: emptySummary(),
        scheduleSections: [],
        history: [],
      }),
    );
    const bytes = await renderer.render(report);
    expect(bytes.byteLength).toBeGreaterThan(small.byteLength * 1.4);
    const text = new TextDecoder('latin1').decode(bytes);
    expect(text).toMatch(/P.gina 2 de/);
  });
});