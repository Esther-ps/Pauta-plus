import type { ScheduleView } from '../../application/schedules/schedule-view.js';
import type { ScheduleKind } from '../../domain/schedules/schedule-kind.js';

/** Etiquetas visibles de tipo de pauta (el identificador técnico sigue siendo `scheduleKind`). */
export const SCHEDULE_KIND_LABELS: Record<ScheduleKind, string> = {
  continuous: 'Crónico',
  temporary: 'Temporal',
  single_dose: 'Dosis única',
  as_needed: 'A demanda',
  cyclic: 'Cíclico',
};

export function scheduleKindLabel(kind: ScheduleKind): string {
  return SCHEDULE_KIND_LABELS[kind];
}

export const FREQUENCY_LABELS: Record<ScheduleView['frequency'], string> = {
  daily: 'Diaria',
  weekly: 'Días concretos de la semana',
  once: 'Puntual',
};

export const WEEKDAYS = [
  { value: 1, label: 'Lunes' },
  { value: 2, label: 'Martes' },
  { value: 3, label: 'Miércoles' },
  { value: 4, label: 'Jueves' },
  { value: 5, label: 'Viernes' },
  { value: 6, label: 'Sábado' },
  { value: 7, label: 'Domingo' },
] as const;

const ERROR_MESSAGES: Readonly<Record<string, string>> = {
  'consent.required': 'Para acceder a las pautas, acepta el consentimiento de privacidad.',
  'product.not_found': 'Selecciona un medicamento o suplemento del catálogo.',
  'product.inactive': 'Selecciona un medicamento o suplemento activo.',
  'schedule.not_found': 'La pauta ya no está disponible.',
  'schedule.dose_invalid': 'Introduce una dosis mayor que cero.',
  'schedule.dose_unit_missing': 'Introduce la unidad de la dosis.',
  'schedule.times_invalid': 'Indica al menos una hora de toma y completa todos los horarios.',
  'schedule.times_repeated': 'Cada horario de toma debe ser distinto.',
  'schedule.frequency_invalid': 'Selecciona una frecuencia.',
  'schedule.weekdays_invalid': 'Selecciona al menos un día de la semana.',
  'schedule.start_date_invalid': 'Introduce una fecha de toma o de inicio válida.',
  'schedule.end_date_invalid': 'Introduce una fecha de finalización válida.',
  'schedule.end_date_before_start': 'La fecha de finalización debe ser igual o posterior a la de inicio.',
  'schedule.end_date_required': 'Indica una fecha de finalización.',
  'schedule.kind_invalid': 'Selecciona un tipo de pauta válido.',
  'schedule.cycle_invalid': 'Revisa el ciclo de días activos y de descanso.',
  'schedule.finalize_not_continuous': 'Solo puedes finalizar pautas crónicas.',
  'schedule.finalize_end_invalid': 'La fecha de fin debe ser hoy o una fecha posterior.',
  'schedule.as_needed_invalid': 'Esta acción solo aplica a pautas a demanda.',
};

export function scheduleMessageForCode(code: string, fallback: string): string {
  return ERROR_MESSAGES[code] ?? fallback;
}

export function formatScheduleDate(date: string): string {
  const [year, month, day] = date.split('-');
  return `${day}/${month}/${year}`;
}

const MONTH_NAMES = [
  'enero',
  'febrero',
  'marzo',
  'abril',
  'mayo',
  'junio',
  'julio',
  'agosto',
  'septiembre',
  'octubre',
  'noviembre',
  'diciembre',
] as const;

export function formatScheduleDateLong(date: string): string {
  const [year, month, day] = date.split('-').map((part) => Number.parseInt(part, 10));
  if (!year || !month || !day) {
    return date;
  }
  const monthName = MONTH_NAMES[month - 1];
  return `${day} de ${monthName} de ${year}`;
}

export function formatScheduleTime24(time: string): string {
  const match = /^(\d{1,2}):(\d{2})$/.exec(time.trim());
  if (!match) {
    return time;
  }
  const hours = Number.parseInt(match[1], 10);
  const minutes = match[2];
  return `${hours.toString().padStart(2, '0')}:${minutes}`;
}
