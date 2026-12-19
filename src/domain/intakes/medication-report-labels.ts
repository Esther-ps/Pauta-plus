import type { ScheduleKind } from '../schedules/schedule-kind.js';
import type { Intake } from './intake.js';
import type { IntakeSchedule } from './intake.js';
import type { MedicationReportVersionRole } from './medication-report.js';

const SCHEDULE_KIND_LABELS: Record<ScheduleKind, string> = {
  continuous: 'Crónico',
  temporary: 'Temporal',
  single_dose: 'Dosis única',
  as_needed: 'A demanda',
  cyclic: 'Cíclico',
};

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

export function medicationReportScheduleKindLabel(schedule: IntakeSchedule): string {
  const kind = SCHEDULE_KIND_LABELS[schedule.scheduleKind];
  if (schedule.scheduleKind === 'cyclic' && schedule.cyclePattern !== null) {
    return `${kind} (${schedule.cyclePattern.onDays} días / ${schedule.cyclePattern.offDays} reposo)`;
  }
  return kind;
}

export function medicationReportScheduleSectionLabel(schedule: IntakeSchedule): string {
  const kind = medicationReportScheduleKindLabel(schedule);
  if (schedule.scheduleKind === 'as_needed') {
    return kind;
  }
  return `${kind} · ${medicationReportFrequencyLabel(schedule)}`;
}

export function medicationReportFrequencyLabel(schedule: IntakeSchedule): string {
  if (schedule.scheduleKind === 'as_needed') {
    return SCHEDULE_KIND_LABELS.as_needed;
  }
  if (schedule.frequency === 'weekly') {
    const days = schedule.weekdays.map((day) => WEEKDAY_LABELS[day] ?? String(day)).join(', ');
    return `${FREQUENCY_LABELS.weekly} (${days})`;
  }
  return FREQUENCY_LABELS[schedule.frequency];
}

export function medicationReportIntakeOriginLabel(intake: Intake): string {
  return intake.intakeOrigin === 'as_needed' ? 'Manual (a demanda)' : 'Programada';
}

export function medicationReportVersionRoleLabel(role: MedicationReportVersionRole): string {
  return role === 'current' ? 'Vigente' : 'Histórica';
}

export function medicationReportIntakeStatusLabel(intake: Intake, now: Date): string {
  if (intake.status === 'taken') {
    return intake.intakeOrigin === 'as_needed' ? 'Realizada (a demanda)' : 'Realizada';
  }
  if (intake.status === 'skipped') return 'Omitida';
  return new Date(intake.plannedAt) <= now ? 'Sin registrar' : 'Pendiente';
}