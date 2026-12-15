import type { DomainError } from '../errors/domain-error.js';
import { scanEvaluationImageInvalid } from '../errors/catalog.js';
import {
  isMedicineBoxRecognitionAttemptId,
  type MedicineBoxRecognitionAttemptMetrics,
} from './medicine-box-image-quality.js';
import type { MedicineBoxCaptureSource } from './medicine-box-image-port.js';
import {
  MEDICINE_BOX_SCAN_ATTEMPT_ERROR_CODES,
  type MedicineBoxScanAttemptErrorCode,
} from './medicine-box-scan-telemetry.js';

const ATTEMPT_ERROR_CODE_SET = new Set<string>(MEDICINE_BOX_SCAN_ATTEMPT_ERROR_CODES);

export const MEDICINE_BOX_SCAN_EVALUATION_IMAGE_EVENT = 'scan_evaluation_image' as const;

/** Esquema de propiedades del evento PostHog de evaluación visual (v1). */
export const EVALUATION_IMAGE_SCHEMA_VERSION = 1;

/** Lado máximo del JPEG re-encodado para evaluación. */
export const EVALUATION_IMAGE_MAX_SIDE_PX = 512;

/** Calidad JPEG (0–1) al re-encodar en WebView. */
export const EVALUATION_IMAGE_JPEG_QUALITY = 0.65;

/** Tiempo máximo para preparar la JPEG de evaluación antes de borrar el fichero temporal. */
export const EVALUATION_IMAGE_PREPARE_TIMEOUT_MS = 3_000;

/**
 * Tope del data URL (`data:image/jpeg;base64,...`) para dejar margen bajo ~1 MB
 * de ingestión habitual de PostHog (propiedades + metadatos SDK).
 */
export const EVALUATION_IMAGE_MAX_DATA_URL_CHARS = 450_000;

/**
 * Tope orientativo del JSON del batch/capture (bytes UTF-8) usado en la PoC de tamaño.
 */
export const EVALUATION_IMAGE_CAPTURE_JSON_MAX_BYTES = 900_000;

export const EVALUATION_IMAGE_DATA_URL_PREFIX = 'data:image/jpeg;base64,' as const;

/** JPEG 1×1 mínimo para pruebas y PoC (data URL completo, no base64 suelto). */
export const EVALUATION_IMAGE_TEST_JPEG_DATA_URL =
  `${EVALUATION_IMAGE_DATA_URL_PREFIX}/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////wgARCAAQABADASIAAhEBAxEB/8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAwDAQACEAMQAAABAP/EABQQAQAAAAAAAAAAAAAAAAAAAAD/2gAIAQEAAQUCf//EABQRAQAAAAAAAAAAAAAAAAAAAAD/2gAIAQMBAT8Bf//EABQRAQAAAAAAAAAAAAAAAAAAAAD/2gAIAQIBAT8Bf//Z`;

export const EVALUATION_IMAGE_PROPERTY_KEYS = [
  'attemptId',
  'evaluationImageSchemaVersion',
  'evaluationImageDataUrl',
  'evaluationImageEncodedBytes',
  'outcome',
  'errorCode',
  'captureSource',
] as const;

const EVALUATION_IMAGE_PROPERTY_KEY_SET = new Set<string>(EVALUATION_IMAGE_PROPERTY_KEYS);

export type MedicineBoxScanEvaluationOutcome = 'succeeded' | 'failed';

export type MedicineBoxScanEvaluationImagePayload = Readonly<{
  attemptId: string;
  evaluationImageSchemaVersion: typeof EVALUATION_IMAGE_SCHEMA_VERSION;
  evaluationImageDataUrl: string;
  evaluationImageEncodedBytes: number;
  outcome: MedicineBoxScanEvaluationOutcome;
  errorCode?: MedicineBoxScanAttemptErrorCode;
  captureSource?: MedicineBoxCaptureSource;
}>;

export type PreparedMedicineBoxEvaluationImage = Readonly<{
  evaluationImageDataUrl: string;
  evaluationImageEncodedBytes: number;
}>;

export type MedicineBoxScanEvaluationImageAttempt = Readonly<{
  metrics: MedicineBoxRecognitionAttemptMetrics;
  outcome: MedicineBoxScanEvaluationOutcome;
  errorCode?: MedicineBoxScanAttemptErrorCode;
  captureSource?: MedicineBoxCaptureSource;
  evaluationImageDataUrl: string;
  evaluationImageEncodedBytes: number;
}>;

function isCaptureSource(value: unknown): value is MedicineBoxCaptureSource {
  return value === 'camera' || value === 'gallery';
}

function isOutcome(value: unknown): value is MedicineBoxScanEvaluationOutcome {
  return value === 'succeeded' || value === 'failed';
}

function isAttemptErrorCode(value: unknown): value is MedicineBoxScanAttemptErrorCode {
  return typeof value === 'string' && ATTEMPT_ERROR_CODE_SET.has(value);
}

export function isEvaluationImageDataUrl(value: string): boolean {
  return (
    value.startsWith(EVALUATION_IMAGE_DATA_URL_PREFIX) &&
    value.length <= EVALUATION_IMAGE_MAX_DATA_URL_CHARS &&
    value.length > EVALUATION_IMAGE_DATA_URL_PREFIX.length
  );
}

export function estimatePostHogEvaluationCaptureUtf8Bytes(
  payload: MedicineBoxScanEvaluationImagePayload,
): number {
  const properties: Record<string, string | number | boolean> = {
    attemptId: payload.attemptId,
    evaluationImageSchemaVersion: payload.evaluationImageSchemaVersion,
    evaluationImageDataUrl: payload.evaluationImageDataUrl,
    evaluationImageEncodedBytes: payload.evaluationImageEncodedBytes,
    outcome: payload.outcome,
    ...(payload.errorCode !== undefined ? { errorCode: payload.errorCode } : {}),
    ...(payload.captureSource !== undefined ? { captureSource: payload.captureSource } : {}),
    token: 'placeholder-project-token',
    distinct_id: 'placeholder-distinct-id',
    $geoip_disable: true,
  };
  return new TextEncoder().encode(
    JSON.stringify({
      event: MEDICINE_BOX_SCAN_EVALUATION_IMAGE_EVENT,
      properties,
    }),
  ).length;
}

export function buildMedicineBoxScanEvaluationImagePayload(
  input: MedicineBoxScanEvaluationImageAttempt,
): MedicineBoxScanEvaluationImagePayload | DomainError {
  const { metrics, evaluationImageDataUrl, evaluationImageEncodedBytes, outcome, errorCode, captureSource } =
    input;

  if (!isMedicineBoxRecognitionAttemptId(metrics.attemptId)) {
    return scanEvaluationImageInvalid();
  }
  if (!isEvaluationImageDataUrl(evaluationImageDataUrl)) {
    return scanEvaluationImageInvalid();
  }
  if (
    !Number.isInteger(evaluationImageEncodedBytes) ||
    evaluationImageEncodedBytes <= 0 ||
    evaluationImageEncodedBytes > EVALUATION_IMAGE_MAX_DATA_URL_CHARS
  ) {
    return scanEvaluationImageInvalid();
  }
  if (!isOutcome(outcome)) {
    return scanEvaluationImageInvalid();
  }
  if (errorCode !== undefined && !isAttemptErrorCode(errorCode)) {
    return scanEvaluationImageInvalid();
  }
  if (captureSource !== undefined && !isCaptureSource(captureSource)) {
    return scanEvaluationImageInvalid();
  }

  const payload: MedicineBoxScanEvaluationImagePayload = {
    attemptId: metrics.attemptId,
    evaluationImageSchemaVersion: EVALUATION_IMAGE_SCHEMA_VERSION,
    evaluationImageDataUrl,
    evaluationImageEncodedBytes,
    outcome,
    ...(errorCode !== undefined ? { errorCode } : {}),
    ...(captureSource !== undefined ? { captureSource } : {}),
  };

  const bytes = estimatePostHogEvaluationCaptureUtf8Bytes(payload);
  if (bytes > EVALUATION_IMAGE_CAPTURE_JSON_MAX_BYTES) {
    return scanEvaluationImageInvalid();
  }

  return payload;
}

export function validateMedicineBoxScanEvaluationImagePayload(
  value: unknown,
): MedicineBoxScanEvaluationImagePayload | DomainError {
  if (typeof value !== 'object' || value === null) {
    return scanEvaluationImageInvalid();
  }
  const record = value as Record<string, unknown>;
  for (const key of Object.keys(record)) {
    if (!EVALUATION_IMAGE_PROPERTY_KEY_SET.has(key)) {
      return scanEvaluationImageInvalid();
    }
  }
  if (typeof record.attemptId !== 'string' || !isMedicineBoxRecognitionAttemptId(record.attemptId)) {
    return scanEvaluationImageInvalid();
  }
  if (record.evaluationImageSchemaVersion !== EVALUATION_IMAGE_SCHEMA_VERSION) {
    return scanEvaluationImageInvalid();
  }
  if (typeof record.evaluationImageDataUrl !== 'string' || !isEvaluationImageDataUrl(record.evaluationImageDataUrl)) {
    return scanEvaluationImageInvalid();
  }
  if (
    typeof record.evaluationImageEncodedBytes !== 'number' ||
    !Number.isInteger(record.evaluationImageEncodedBytes) ||
    record.evaluationImageEncodedBytes <= 0
  ) {
    return scanEvaluationImageInvalid();
  }
  if (!isOutcome(record.outcome)) {
    return scanEvaluationImageInvalid();
  }
  if (record.errorCode !== undefined && !isAttemptErrorCode(record.errorCode)) {
    return scanEvaluationImageInvalid();
  }
  if (record.captureSource !== undefined && !isCaptureSource(record.captureSource)) {
    return scanEvaluationImageInvalid();
  }

  const payload: MedicineBoxScanEvaluationImagePayload = {
    attemptId: record.attemptId,
    evaluationImageSchemaVersion: EVALUATION_IMAGE_SCHEMA_VERSION,
    evaluationImageDataUrl: record.evaluationImageDataUrl,
    evaluationImageEncodedBytes: record.evaluationImageEncodedBytes,
    outcome: record.outcome,
    ...(record.errorCode !== undefined ? { errorCode: record.errorCode } : {}),
    ...(record.captureSource !== undefined ? { captureSource: record.captureSource } : {}),
  };

  if (estimatePostHogEvaluationCaptureUtf8Bytes(payload) > EVALUATION_IMAGE_CAPTURE_JSON_MAX_BYTES) {
    return scanEvaluationImageInvalid();
  }

  return payload;
}

export function evaluationImagePayloadProperties(
  payload: MedicineBoxScanEvaluationImagePayload,
): Record<string, string | number> {
  const properties: Record<string, string | number> = {
    attemptId: payload.attemptId,
    evaluationImageSchemaVersion: payload.evaluationImageSchemaVersion,
    evaluationImageDataUrl: payload.evaluationImageDataUrl,
    evaluationImageEncodedBytes: payload.evaluationImageEncodedBytes,
    outcome: payload.outcome,
  };
  if (payload.errorCode !== undefined) {
    properties.errorCode = payload.errorCode;
  }
  if (payload.captureSource !== undefined) {
    properties.captureSource = payload.captureSource;
  }
  return properties;
}