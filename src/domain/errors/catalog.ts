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

const REMINDER_LABEL = 'reminder';

export function reminderPostponeNotAllowed(): DomainError {
  return { kind: 'CONFLICT', code: `${REMINDER_LABEL}.postpone_not_allowed` };
}

export function reminderPostponeIntervalInvalid(): DomainError {
  return { kind: 'VALIDATION', code: `${REMINDER_LABEL}.postpone_interval_invalid` };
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

export function productCimaNregistroInvalid(): DomainError {
  return { kind: 'VALIDATION', code: `${PRODUCT_LABEL}.cima_nregistro_invalid` };
}

export function productCimaDuplicate(): DomainError {
  return { kind: 'CONFLICT', code: `${PRODUCT_LABEL}.cima_duplicate` };
}

const CIMA_LABEL = 'cima';

export function cimaSearchTextMissing(): DomainError {
  return { kind: 'VALIDATION', code: `${CIMA_LABEL}.search_text_missing` };
}

export function cimaNotFound(): DomainError {
  return { kind: 'NOT_FOUND', code: `${CIMA_LABEL}.not_found` };
}

export function cimaUnavailable(): DomainError {
  return { kind: 'UNAVAILABLE', code: `${CIMA_LABEL}.unavailable` };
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

export function scheduleKindInvalid(): DomainError {
  return { kind: 'VALIDATION', code: `${SCHEDULE_LABEL}.kind_invalid` };
}

export function scheduleCycleInvalid(): DomainError {
  return { kind: 'VALIDATION', code: `${SCHEDULE_LABEL}.cycle_invalid` };
}

export function scheduleEndDateRequired(): DomainError {
  return { kind: 'VALIDATION', code: `${SCHEDULE_LABEL}.end_date_required` };
}

export function scheduleFinalizeNotContinuous(): DomainError {
  return { kind: 'VALIDATION', code: `${SCHEDULE_LABEL}.finalize_not_continuous` };
}

export function scheduleFinalizeEndInvalid(): DomainError {
  return { kind: 'VALIDATION', code: `${SCHEDULE_LABEL}.finalize_end_invalid` };
}

export function scheduleAsNeededInvalid(): DomainError {
  return { kind: 'VALIDATION', code: `${SCHEDULE_LABEL}.as_needed_invalid` };
}

const SCAN_LABEL = 'scan';

export function scanPermissionDenied(): DomainError {
  return { kind: 'VALIDATION', code: `${SCAN_LABEL}.permission_denied` };
}

export function scanUnavailable(): DomainError {
  return { kind: 'UNAVAILABLE', code: `${SCAN_LABEL}.unavailable` };
}

export function scanTextMissing(): DomainError {
  return { kind: 'VALIDATION', code: `${SCAN_LABEL}.text_missing` };
}

export function scanNationalCodeUnresolved(): DomainError {
  return { kind: 'VALIDATION', code: `${SCAN_LABEL}.national_code_unresolved` };
}

export function scanBusy(): DomainError {
  return { kind: 'CONFLICT', code: `${SCAN_LABEL}.busy` };
}

export function scanImageTooLarge(): DomainError {
  return { kind: 'VALIDATION', code: `${SCAN_LABEL}.image_too_large` };
}

export function scanRecognitionTimeout(): DomainError {
  return { kind: 'UNAVAILABLE', code: `${SCAN_LABEL}.recognition_timeout` };
}

export function scanAttemptsExceeded(): DomainError {
  return { kind: 'VALIDATION', code: `${SCAN_LABEL}.attempts_exceeded` };
}

export function scanTelemetryInvalid(): DomainError {
  return { kind: 'VALIDATION', code: `${SCAN_LABEL}.telemetry_invalid` };
}

export function scanEvaluationImageInvalid(): DomainError {
  return { kind: 'VALIDATION', code: `${SCAN_LABEL}.evaluation_image_invalid` };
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

const REPORT_LABEL = 'report';

export function reportRangeTooLong(): DomainError {
  return { kind: 'VALIDATION', code: `${REPORT_LABEL}.range_too_long` };
}
