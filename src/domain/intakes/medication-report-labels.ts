import type { Intake } from './intake.js';
import type { IntakeSchedule } from './intake.js';
import type { MedicationReportVersionRole } from './medication-report.js';

const FREQUENCY_LABELS: Record<IntakeSchedule['frequency'], string> = {
  daily: 'Diaria',
  weekly: 'Días concretos de la semana',
  once: 'Puntual',
};

const WEEKDAY_LABELS: Record<number, string> = {
  1: 'Lun',
  2: 'Mar',
  3: 'Mié',
  4: 'Jue',
  5: 'Vie',
  6: 'Sáb',
  7: 'Dom',
};

export function medicationReportFrequencyLabel(schedule: IntakeSchedule): string {
  if (schedule.frequency === 'weekly') {
    const days = schedule.weekdays.map((day) => WEEKDAY_LABELS[day] ?? String(day)).join(', ');
    return `${FREQUENCY_LABELS.weekly} (${days})`;
  }
  return FREQUENCY_LABELS[schedule.frequency];
}

export function medicationReportVersionRoleLabel(role: MedicationReportVersionRole): string {
  return role === 'current' ? 'Vigente' : 'Histórica';
}

export function medicationReportIntakeStatusLabel(intake: Intake, now: Date): string {
  if (intake.status === 'taken') return 'Realizada';
  if (intake.status === 'skipped') return 'Omitida';
  return new Date(intake.plannedAt) <= now ? 'Sin registrar' : 'Pendiente';
}