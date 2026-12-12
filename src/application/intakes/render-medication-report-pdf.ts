import type { MedicationReportRenderer } from '../../domain/reports/medication-report-renderer.js';
import type { MedicationReport } from '../../domain/intakes/medication-report.js';
import type { Result } from '../result.js';
import { technicalUnexpected } from '../result.js';

export type MedicationReportPdfDeps = Readonly<{
  renderer: MedicationReportRenderer;
}>;

export async function renderMedicationReportPdf(
  deps: MedicationReportPdfDeps,
  report: MedicationReport,
): Promise<Result<Uint8Array>> {
  try {
    const bytes = await deps.renderer.render(report);
    return { ok: true, value: bytes };
  } catch {
    return technicalUnexpected();
  }
}

export function medicationReportPdfFilename(generatedAt: string): string {
  const date = new Date(generatedAt);
  const civil = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
  return `informe-pauta-plus-${civil}.pdf`;
}