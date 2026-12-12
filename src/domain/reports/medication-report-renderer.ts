import type { MedicationReport } from '../intakes/medication-report.js';

export type MedicationReportRenderer = {
  render(report: MedicationReport): Promise<Uint8Array>;
};