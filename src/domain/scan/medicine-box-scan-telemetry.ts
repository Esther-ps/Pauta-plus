import type { DomainError } from '../errors/domain-error.js';
import { scanTelemetryInvalid } from '../errors/catalog.js';
import type { MedicineBoxCaptureSource } from './medicine-box-image-port.js';
import { MEDICINE_BOX_DRAFT_FIELD_COUNT, fieldFillRate } from './count-recognized-medicine-box-fields.js';
import {
  RECOGNITION_ATTEMPT_METRIC_KEYS,
  type MedicineBoxRecognitionAttemptMetrics,
  validateMedicineBoxRecognitionAttemptMetrics,
} from './medicine-box-image-quality.js';

export const MEDICINE_BOX_SCAN_TELEMETRY_EVENTS = [
  'session_started',
  'attempt_failed',
  'attempt_succeeded',
  'session_cancelled',
  'session_failed',
  'session_completed',
] as const;

export type MedicineBoxScanTelemetryEvent = (typeof MEDICINE_BOX_SCAN_TELEMETRY_EVENTS)[number];

export const MEDICINE_BOX_SCAN_ATTEMPT_ERROR_CODES = [
  'scan.permission_denied',
  'scan.unavailable',
  'scan.text_missing',
  'scan.busy',
  'scan.image_too_large',
  'scan.recognition_timeout',
  'scan.attempts_exceeded',
  'consent.required',
  'technical.unexpected',
] as const;

export type MedicineBoxScanAttemptErrorCode = (typeof MEDICINE_BOX_SCAN_ATTEMPT_ERROR_CODES)[number];

type RecognitionAvailable = Readonly<{ recognitionAvailable: true }>;

export type MedicineBoxScanSessionStarted = RecognitionAvailable &
  Readonly<{
    event: 'session_started';
  }>;

export type MedicineBoxScanAttemptFailed = RecognitionAvailable &
  Readonly<{
    event: 'attempt_failed';
    attemptIndex: number;
    errorCode: MedicineBoxScanAttemptErrorCode;
  }> &
  Partial<MedicineBoxRecognitionAttemptMetrics>;

export type MedicineBoxScanAttemptSucceeded = RecognitionAvailable &
  Readonly<{
    event: 'attempt_succeeded';
    attemptIndex: number;
    ocrDurationMs: number;
    flowDurationMs: number;
    recognizedFieldCount: number;
    expectedFieldCount: typeof MEDICINE_BOX_DRAFT_FIELD_COUNT;
    fieldFillRate: number;
    captureSource: MedicineBoxCaptureSource;
  }> &
  MedicineBoxRecognitionAttemptMetrics;

export type MedicineBoxScanSessionCancelled = RecognitionAvailable &
  Readonly<{
    event: 'session_cancelled';
    attemptCount: number;
    succeededAttemptCount: number;
    errorCode?: MedicineBoxScanAttemptErrorCode;
  }>;

export type MedicineBoxScanSessionFailed = RecognitionAvailable &
  Readonly<{
    event: 'session_failed';
    attemptCount: number;
    succeededAttemptCount: number;
    errorCode: MedicineBoxScanAttemptErrorCode;
  }>;

export type MedicineBoxScanSessionCompleted = RecognitionAvailable &
  Readonly<{
    event: 'session_completed';
    attemptCount: number;
    succeededAttemptCount: number;
    errorCode?: MedicineBoxScanAttemptErrorCode;
  }>;

export type MedicineBoxScanObservation =
  | MedicineBoxScanSessionStarted
  | MedicineBoxScanAttemptFailed
  | MedicineBoxScanAttemptSucceeded
  | MedicineBoxScanSessionCancelled
  | MedicineBoxScanSessionFailed
  | MedicineBoxScanSessionCompleted;

const ATTEMPT_ERROR_CODE_SET = new Set<string>(MEDICINE_BOX_SCAN_ATTEMPT_ERROR_CODES);
const TELEMETRY_EVENT_SET = new Set<string>(MEDICINE_BOX_SCAN_TELEMETRY_EVENTS);
const MAX_COUNT = Number.MAX_SAFE_INTEGER;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function hasExactKeys(
  value: Record<string, unknown>,
  required: readonly string[],
  optional: readonly string[] = [],
): boolean {
  const allowed = new Set<string>([...required, ...optional]);
  const keys = Object.keys(value);
  if (keys.some((key) => !allowed.has(key))) {
    return false;
  }
  return required.every((key) => Object.hasOwn(value, key));
}

function isTelemetryEvent(value: unknown): value is MedicineBoxScanTelemetryEvent {
  return typeof value === 'string' && TELEMETRY_EVENT_SET.has(value);
}

function isAttemptErrorCode(value: unknown): value is MedicineBoxScanAttemptErrorCode {
  return typeof value === 'string' && ATTEMPT_ERROR_CODE_SET.has(value);
}

function isSafeIntegerInRange(value: unknown, min: number, max: number): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= min && value <= max;
}

function isCaptureSource(value: unknown): value is MedicineBoxCaptureSource {
  return value === 'camera' || value === 'gallery';
}

function hasAnyRecognitionMetricKey(value: Record<string, unknown>): boolean {
  return RECOGNITION_ATTEMPT_METRIC_KEYS.some((key) => Object.hasOwn(value, key));
}

function validateOptionalRecognitionMetrics(
  value: Record<string, unknown>,
  options: Readonly<{ requireCaptureSource: boolean }> = { requireCaptureSource: false },
): MedicineBoxRecognitionAttemptMetrics | undefined | DomainError {
  if (!hasAnyRecognitionMetricKey(value)) {
    return undefined;
  }
  if (options.requireCaptureSource && !isCaptureSource(value.captureSource)) {
    return scanTelemetryInvalid();
  }
  const validated = validateMedicineBoxRecognitionAttemptMetrics(value);
  if (typeof validated === 'object' && 'kind' in validated) {
    return validated;
  }
  if (
    Object.hasOwn(value, 'ocrDurationMs') &&
    typeof value.ocrDurationMs === 'number' &&
    value.ocrDurationMs !== validated.ocrDurationMs
  ) {
    return scanTelemetryInvalid();
  }
  return validated;
}

function validateRequiredRecognitionMetrics(
  value: Record<string, unknown>,
): MedicineBoxRecognitionAttemptMetrics | DomainError {
  const validated = validateMedicineBoxRecognitionAttemptMetrics(value);
  if ('kind' in validated) {
    return validated;
  }
  return validated;
}

function optionalAttemptErrorCode(
  value: Record<string, unknown>,
): MedicineBoxScanAttemptErrorCode | undefined | DomainError {
  if (!Object.hasOwn(value, 'errorCode')) {
    return undefined;
  }
  if (!isAttemptErrorCode(value.errorCode)) {
    return scanTelemetryInvalid();
  }
  return value.errorCode;
}

function sessionCounts(
  value: Record<string, unknown>,
): { attemptCount: number; succeededAttemptCount: number } | DomainError {
  if (!isSafeIntegerInRange(value.attemptCount, 0, MAX_COUNT)) {
    return scanTelemetryInvalid();
  }
  if (!isSafeIntegerInRange(value.succeededAttemptCount, 0, value.attemptCount)) {
    return scanTelemetryInvalid();
  }
  return {
    attemptCount: value.attemptCount,
    succeededAttemptCount: value.succeededAttemptCount,
  };
}

function validateSessionStarted(value: Record<string, unknown>): MedicineBoxScanSessionStarted | DomainError {
  if (!hasExactKeys(value, ['event', 'recognitionAvailable'])) {
    return scanTelemetryInvalid();
  }
  if (value.recognitionAvailable !== true) {
    return scanTelemetryInvalid();
  }
  return { event: 'session_started', recognitionAvailable: true };
}

function validateAttemptFailed(value: Record<string, unknown>): MedicineBoxScanAttemptFailed | DomainError {
  if (
    !hasExactKeys(
      value,
      ['event', 'recognitionAvailable', 'attemptIndex', 'errorCode'],
      [...RECOGNITION_ATTEMPT_METRIC_KEYS, 'captureSource'],
    )
  ) {
    return scanTelemetryInvalid();
  }
  if (value.recognitionAvailable !== true) {
    return scanTelemetryInvalid();
  }
  if (!isSafeIntegerInRange(value.attemptIndex, 1, MAX_COUNT)) {
    return scanTelemetryInvalid();
  }
  if (!isAttemptErrorCode(value.errorCode)) {
    return scanTelemetryInvalid();
  }
  const hasRecognitionMetrics = hasAnyRecognitionMetricKey(value);
  const metrics = validateOptionalRecognitionMetrics(value, {
    requireCaptureSource: hasRecognitionMetrics,
  });
  if (metrics !== undefined && typeof metrics === 'object' && 'kind' in metrics) {
    return metrics;
  }
  return {
    event: 'attempt_failed',
    recognitionAvailable: true,
    attemptIndex: value.attemptIndex,
    errorCode: value.errorCode,
    ...(metrics !== undefined && isCaptureSource(value.captureSource)
      ? { captureSource: value.captureSource }
      : {}),
    ...(metrics ?? {}),
  };
}

function validateAttemptSucceeded(value: Record<string, unknown>): MedicineBoxScanAttemptSucceeded | DomainError {
  if (
    !hasExactKeys(
      value,
      [
        'event',
        'recognitionAvailable',
        'attemptIndex',
        'ocrDurationMs',
        'flowDurationMs',
        'recognizedFieldCount',
        'expectedFieldCount',
        'fieldFillRate',
        'captureSource',
        ...RECOGNITION_ATTEMPT_METRIC_KEYS,
      ],
    )
  ) {
    return scanTelemetryInvalid();
  }
  if (value.recognitionAvailable !== true) {
    return scanTelemetryInvalid();
  }
  if (!isSafeIntegerInRange(value.attemptIndex, 1, MAX_COUNT)) {
    return scanTelemetryInvalid();
  }
  if (!isSafeIntegerInRange(value.ocrDurationMs, 0, MAX_COUNT)) {
    return scanTelemetryInvalid();
  }
  if (!isSafeIntegerInRange(value.flowDurationMs, 0, MAX_COUNT)) {
    return scanTelemetryInvalid();
  }
  if (value.flowDurationMs < value.ocrDurationMs) {
    return scanTelemetryInvalid();
  }
  if (!isSafeIntegerInRange(value.recognizedFieldCount, 0, MEDICINE_BOX_DRAFT_FIELD_COUNT)) {
    return scanTelemetryInvalid();
  }
  if (value.expectedFieldCount !== MEDICINE_BOX_DRAFT_FIELD_COUNT) {
    return scanTelemetryInvalid();
  }
  if (!isCaptureSource(value.captureSource)) {
    return scanTelemetryInvalid();
  }
  const rate = fieldFillRate(value.recognizedFieldCount);
  if (typeof value.fieldFillRate !== 'number' || !Object.is(value.fieldFillRate, rate)) {
    return scanTelemetryInvalid();
  }
  const metrics = validateRequiredRecognitionMetrics(value);
  if ('kind' in metrics) {
    return metrics;
  }
  if (value.ocrDurationMs !== metrics.ocrDurationMs) {
    return scanTelemetryInvalid();
  }
  return {
    event: 'attempt_succeeded',
    recognitionAvailable: true,
    attemptIndex: value.attemptIndex,
    flowDurationMs: value.flowDurationMs,
    recognizedFieldCount: value.recognizedFieldCount,
    expectedFieldCount: MEDICINE_BOX_DRAFT_FIELD_COUNT,
    fieldFillRate: rate,
    captureSource: value.captureSource,
    ...metrics,
  };
}

function validateSessionCancelled(value: Record<string, unknown>): MedicineBoxScanSessionCancelled | DomainError {
  if (!hasExactKeys(value, ['event', 'recognitionAvailable', 'attemptCount', 'succeededAttemptCount'], ['errorCode'])) {
    return scanTelemetryInvalid();
  }
  if (value.recognitionAvailable !== true) {
    return scanTelemetryInvalid();
  }
  const counts = sessionCounts(value);
  if ('kind' in counts) {
    return counts;
  }
  if (counts.succeededAttemptCount !== 0) {
    return scanTelemetryInvalid();
  }
  if (counts.attemptCount === 0 && Object.hasOwn(value, 'errorCode')) {
    return scanTelemetryInvalid();
  }
  const errorCode = optionalAttemptErrorCode(value);
  if (errorCode !== undefined && typeof errorCode === 'object') {
    return errorCode;
  }
  if (errorCode === undefined) {
    return {
      event: 'session_cancelled',
      recognitionAvailable: true,
      attemptCount: counts.attemptCount,
      succeededAttemptCount: counts.succeededAttemptCount,
    };
  }
  return {
    event: 'session_cancelled',
    recognitionAvailable: true,
    attemptCount: counts.attemptCount,
    succeededAttemptCount: counts.succeededAttemptCount,
    errorCode,
  };
}

function validateSessionFailed(value: Record<string, unknown>): MedicineBoxScanSessionFailed | DomainError {
  if (!hasExactKeys(value, ['event', 'recognitionAvailable', 'attemptCount', 'succeededAttemptCount', 'errorCode'])) {
    return scanTelemetryInvalid();
  }
  if (value.recognitionAvailable !== true) {
    return scanTelemetryInvalid();
  }
  const counts = sessionCounts(value);
  if ('kind' in counts) {
    return counts;
  }
  if (counts.attemptCount < 1 || counts.succeededAttemptCount !== 0) {
    return scanTelemetryInvalid();
  }
  if (!isAttemptErrorCode(value.errorCode)) {
    return scanTelemetryInvalid();
  }
  return {
    event: 'session_failed',
    recognitionAvailable: true,
    attemptCount: counts.attemptCount,
    succeededAttemptCount: counts.succeededAttemptCount,
    errorCode: value.errorCode,
  };
}

function validateSessionCompleted(value: Record<string, unknown>): MedicineBoxScanSessionCompleted | DomainError {
  if (!hasExactKeys(value, ['event', 'recognitionAvailable', 'attemptCount', 'succeededAttemptCount'], ['errorCode'])) {
    return scanTelemetryInvalid();
  }
  if (value.recognitionAvailable !== true) {
    return scanTelemetryInvalid();
  }
  const counts = sessionCounts(value);
  if ('kind' in counts) {
    return counts;
  }
  if (counts.succeededAttemptCount < 1) {
    return scanTelemetryInvalid();
  }
  const errorCode = optionalAttemptErrorCode(value);
  if (errorCode !== undefined && typeof errorCode === 'object') {
    return errorCode;
  }
  if (errorCode === undefined) {
    return {
      event: 'session_completed',
      recognitionAvailable: true,
      attemptCount: counts.attemptCount,
      succeededAttemptCount: counts.succeededAttemptCount,
    };
  }
  return {
    event: 'session_completed',
    recognitionAvailable: true,
    attemptCount: counts.attemptCount,
    succeededAttemptCount: counts.succeededAttemptCount,
    errorCode,
  };
}

export function validateMedicineBoxScanObservation(input: unknown): MedicineBoxScanObservation | DomainError {
  if (!isRecord(input) || !isTelemetryEvent(input.event)) {
    return scanTelemetryInvalid();
  }
  switch (input.event) {
    case 'session_started':
      return validateSessionStarted(input);
    case 'attempt_failed':
      return validateAttemptFailed(input);
    case 'attempt_succeeded':
      return validateAttemptSucceeded(input);
    case 'session_cancelled':
      return validateSessionCancelled(input);
    case 'session_failed':
      return validateSessionFailed(input);
    case 'session_completed':
      return validateSessionCompleted(input);
  }
}
