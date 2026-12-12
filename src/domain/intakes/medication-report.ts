import { intakeRangeInvalid, reportRangeTooLong } from '../errors/catalog.js';
import type { DomainError } from '../errors/domain-error.js';
import type { Product, ProductType } from '../products/product.js';
import type { IntakeSummary } from './intake-summary.js';
import type { Intake, IntakeSchedule, ScheduleValidity } from './intake.js';
import { isScheduleValidOn } from './intake.js';
import type { IntakeScheduleRecord } from './intake-repository.js';

export const MEDICATION_REPORT_DISCLAIMER_KEY = 'medication_report.non_clinical_notice';
export const MEDICATION_REPORT_MAX_CIVIL_DAYS = 366;

export type MedicationReportVersionRole = 'current' | 'historical';

export type MedicationReportScheduleSection = Readonly<{
  scheduleId: string;
  productId: string;
  productName: string;
  productType: ProductType;
  presentation: string;
  concentration: string | null;
  schedule: IntakeSchedule;
  snapshotDoseAmount: string;
  snapshotDoseUnit: string;
  versionRole: MedicationReportVersionRole;
  knownFrom: string;
  validity: readonly ScheduleValidity[];
}>;

export type MedicationReportHistoryDay = Readonly<{
  date: string;
  intakes: readonly Intake[];
}>;

export type MedicationReport = Readonly<{
  generatedAt: string;
  fromDate: string;
  throughDate: string;
  productId?: string;
  summary: IntakeSummary;
  scheduleSections: readonly MedicationReportScheduleSection[];
  historyByDate: readonly MedicationReportHistoryDay[];
  disclaimerKey: string;
}>;

export function civilDaysInclusive(fromDate: string, throughDate: string): number {
  const start = new Date(`${fromDate}T00:00:00Z`).getTime();
  const end = new Date(`${throughDate}T00:00:00Z`).getTime();
  return Math.floor((end - start) / 86_400_000) + 1;
}

export function validateMedicationReportRange(fromDate: string, throughDate: string): DomainError | null {
  if (fromDate > throughDate) return intakeRangeInvalid();
  if (civilDaysInclusive(fromDate, throughDate) > MEDICATION_REPORT_MAX_CIVIL_DAYS) return reportRangeTooLong();
  return null;
}

export function scheduleVersionOverlapsRange(
  record: IntakeScheduleRecord,
  fromDate: string,
  throughDate: string,
): boolean {
  let day = fromDate;
  while (day <= throughDate) {
    if (isScheduleValidOn(day, record.schedule, record.validity)) return true;
    day = addCivilDay(day);
  }
  return false;
}

export function scheduleVersionRole(record: IntakeScheduleRecord): MedicationReportVersionRole {
  return record.validity.some((period) => period.through === null) ? 'current' : 'historical';
}

export function groupIntakeHistoryByDate(intakes: readonly Intake[]): MedicationReportHistoryDay[] {
  const byDate = new Map<string, Intake[]>();
  for (const intake of intakes) {
    const bucket = byDate.get(intake.plannedDate);
    if (bucket) bucket.push(intake);
    else byDate.set(intake.plannedDate, [intake]);
  }
  return [...byDate.entries()]
    .sort(([left], [right]) => right.localeCompare(left))
    .map(([date, rows]) => ({ date, intakes: rows }));
}

export function buildMedicationReportScheduleSections(
  records: readonly IntakeScheduleRecord[],
  products: ReadonlyMap<string, Product>,
  fromDate: string,
  throughDate: string,
  productId?: string,
): MedicationReportScheduleSection[] {
  const sections: MedicationReportScheduleSection[] = [];
  for (const record of records) {
    if (productId !== undefined && record.schedule.productId !== productId) continue;
    if (!scheduleVersionOverlapsRange(record, fromDate, throughDate)) continue;
    const product = products.get(record.schedule.productId);
    const versionRole = scheduleVersionRole(record);
    const isHistorical = versionRole === 'historical';
    sections.push({
      scheduleId: record.schedule.id,
      productId: record.schedule.productId,
      productName: isHistorical ? record.snapshot.productName : (product?.name ?? record.snapshot.productName),
      productType: product?.productType ?? 'medication',
      presentation: isHistorical ? '' : (product?.presentation ?? ''),
      concentration: isHistorical ? null : (product?.concentration ?? null),
      schedule: record.schedule,
      snapshotDoseAmount: record.snapshot.doseAmount,
      snapshotDoseUnit: record.snapshot.doseUnit,
      versionRole,
      knownFrom: record.knownFrom,
      validity: record.validity,
    });
  }
  return sections.sort((left, right) =>
    left.scheduleId.localeCompare(right.scheduleId) || left.knownFrom.localeCompare(right.knownFrom),
  );
}

export function assembleMedicationReport(input: Readonly<{
  generatedAt: string;
  fromDate: string;
  throughDate: string;
  productId?: string;
  summary: IntakeSummary;
  scheduleSections: readonly MedicationReportScheduleSection[];
  history: readonly Intake[];
}>): MedicationReport {
  return {
    generatedAt: input.generatedAt,
    fromDate: input.fromDate,
    throughDate: input.throughDate,
    productId: input.productId,
    summary: input.summary,
    scheduleSections: input.scheduleSections,
    historyByDate: groupIntakeHistoryByDate(input.history),
    disclaimerKey: MEDICATION_REPORT_DISCLAIMER_KEY,
  };
}

function addCivilDay(date: string): string {
  const next = new Date(`${date}T00:00:00Z`);
  next.setUTCDate(next.getUTCDate() + 1);
  return next.toISOString().slice(0, 10);
}