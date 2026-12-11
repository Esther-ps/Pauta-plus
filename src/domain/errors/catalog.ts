import type { DomainError } from './domain-error.js';

const NOTIFICATION_LABEL = 'notification';

export function notificationPermissionDenied(): DomainError {
  return { kind: 'VALIDATION', code: `${NOTIFICATION_LABEL}.permission_denied` };
}

export function notificationUnavailable(): DomainError {
  return { kind: 'UNAVAILABLE', code: `${NOTIFICATION_LABEL}.unavailable` };
}

export function notificationMissing(): DomainError {
  return { kind: 'NOT_FOUND', code: `${NOTIFICATION_LABEL}.missing` };
}

const PRODUCT_LABEL = 'product';

export function productNameMissing(): DomainError {
  return { kind: 'VALIDATION', code: `${PRODUCT_LABEL}.name_missing` };
}

export function productPresentationMissing(): DomainError {
  return { kind: 'VALIDATION', code: `${PRODUCT_LABEL}.presentation_missing` };
}

export function productTypeInvalid(): DomainError {
  return { kind: 'VALIDATION', code: `${PRODUCT_LABEL}.type_invalid` };
}

export function productNotFound(): DomainError {
  return { kind: 'NOT_FOUND', code: `${PRODUCT_LABEL}.not_found` };
}

export function productInactive(): DomainError {
  return { kind: 'CONFLICT', code: `${PRODUCT_LABEL}.inactive` };
}

const SCHEDULE_LABEL = 'schedule';

export function scheduleDoseInvalid(): DomainError {
  return { kind: 'VALIDATION', code: `${SCHEDULE_LABEL}.dose_invalid` };
}

export function scheduleDoseUnitMissing(): DomainError {
  return { kind: 'VALIDATION', code: `${SCHEDULE_LABEL}.dose_unit_missing` };
}

export function scheduleTimesInvalid(): DomainError {
  return { kind: 'VALIDATION', code: `${SCHEDULE_LABEL}.times_invalid` };
}

export function scheduleTimesRepeated(): DomainError {
  return { kind: 'VALIDATION', code: `${SCHEDULE_LABEL}.times_repeated` };
}

export function scheduleFrequencyInvalid(): DomainError {
  return { kind: 'VALIDATION', code: `${SCHEDULE_LABEL}.frequency_invalid` };
}

export function scheduleWeekdaysInvalid(): DomainError {
  return { kind: 'VALIDATION', code: `${SCHEDULE_LABEL}.weekdays_invalid` };
}

export function scheduleStartDateInvalid(): DomainError {
  return { kind: 'VALIDATION', code: `${SCHEDULE_LABEL}.start_date_invalid` };
}

export function scheduleEndDateInvalid(): DomainError {
  return { kind: 'VALIDATION', code: `${SCHEDULE_LABEL}.end_date_invalid` };
}

export function scheduleEndDateBeforeStart(): DomainError {
  return { kind: 'VALIDATION', code: `${SCHEDULE_LABEL}.end_date_before_start` };
}

export function scheduleNotFound(): DomainError {
  return { kind: 'NOT_FOUND', code: `${SCHEDULE_LABEL}.not_found` };
}

const CONSENT_LABEL = 'consent';

export function consentRequired(): DomainError {
  return { kind: 'CONFLICT', code: `${CONSENT_LABEL}.required` };
}

const INTAKE_LABEL = 'intake';

export function intakeNotFound(): DomainError {
  return { kind: 'NOT_FOUND', code: `${INTAKE_LABEL}.not_found` };
}

export function intakeDateInvalid(): DomainError {
  return { kind: 'VALIDATION', code: `${INTAKE_LABEL}.date_invalid` };
}

export function intakeTimeInvalid(): DomainError {
  return { kind: 'VALIDATION', code: `${INTAKE_LABEL}.time_invalid` };
}

export function intakeRangeInvalid(): DomainError {
  return { kind: 'VALIDATION', code: `${INTAKE_LABEL}.range_invalid` };
}

export function intakeStatusInvalid(): DomainError {
  return { kind: 'VALIDATION', code: `${INTAKE_LABEL}.status_invalid` };
}

export function intakeActualTimeInvalid(): DomainError {
  return { kind: 'VALIDATION', code: `${INTAKE_LABEL}.actual_time_invalid` };
}
