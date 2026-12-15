/**
 * Métricas técnicas de imagen para correlacionar con resultados OCR (sin enviar la imagen).
 * Puntuaciones enteras 0..MEDICINE_BOX_IMAGE_QUALITY_SCORE_MAX (diezmilésimas de unidad).
 */

import type { DomainError } from '../errors/domain-error.js';
import { scanTelemetryInvalid } from '../errors/catalog.js';
import {
  MEDICINE_BOX_IMAGE_MAX_BYTES,
  MEDICINE_BOX_IMAGE_MAX_DIMENSION_PX,
} from './medicine-box-ocr-guardrails.js';

export const MEDICINE_BOX_IMAGE_QUALITY_SCORE_MAX = 10_000;

export const MEDICINE_BOX_IMAGE_QUALITY_SAMPLE_MAX_SIDE = 512;

export const MEDICINE_BOX_IMAGE_OVEREXPOSURE_LUMINANCE_THRESHOLD = 250;

export const MEDICINE_BOX_IMAGE_QUALITY_METRICS_SCHEMA_VERSION = 2 as const;

export const IMAGE_QUALITY_MEASUREMENT_STATUSES = ['validated', 'unavailable'] as const;

export type ImageQualityMeasurementStatus = (typeof IMAGE_QUALITY_MEASUREMENT_STATUSES)[number];

export type MedicineBoxImageQualityScores = Readonly<{
  sharpnessScore: number;
  brightnessScore: number;
  contrastScore: number;
  overexposureScore: number;
}>;

export const IMAGE_QUALITY_SCORE_KEYS = [
  'sharpnessScore',
  'brightnessScore',
  'contrastScore',
  'overexposureScore',
] as const;

type RecognitionAttemptMetricsCore = Readonly<{
  attemptId: string;
  imageQualityMetricsSchemaVersion: typeof MEDICINE_BOX_IMAGE_QUALITY_METRICS_SCHEMA_VERSION;
  imageQualityMeasurementStatus: ImageQualityMeasurementStatus;
  imageWidthPx: number;
  imageHeightPx: number;
  imageBytes: number;
  ocrLineCount: number;
  imageQualityDurationMs: number;
  ocrDurationMs: number;
}>;

export type MedicineBoxRecognitionAttemptMetrics =
  | (RecognitionAttemptMetricsCore &
      MedicineBoxImageQualityScores & { imageQualityMeasurementStatus: 'validated' })
  | (RecognitionAttemptMetricsCore & { imageQualityMeasurementStatus: 'unavailable' });

export type MedicineBoxImageQualityMeasureResult = Readonly<{
  status: ImageQualityMeasurementStatus;
  imageWidthPx: number;
  imageHeightPx: number;
  imageBytes: number;
  durationMs: number;
  scores?: MedicineBoxImageQualityScores;
}>;

const ATTEMPT_ID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function newMedicineBoxRecognitionAttemptId(): string {
  return crypto.randomUUID();
}

export function isMedicineBoxRecognitionAttemptId(value: string): boolean {
  return ATTEMPT_ID_RE.test(value);
}

function clampScore(value: number): number {
  if (!Number.isFinite(value)) {
    return 0;
  }
  const rounded = Math.round(value);
  if (rounded <= 0) {
    return 0;
  }
  if (rounded >= MEDICINE_BOX_IMAGE_QUALITY_SCORE_MAX) {
    return MEDICINE_BOX_IMAGE_QUALITY_SCORE_MAX;
  }
  return rounded;
}

function scoreFromUnitInterval(unit: number): number {
  return clampScore(unit * MEDICINE_BOX_IMAGE_QUALITY_SCORE_MAX);
}

function rgbToLuminance(r: number, g: number, b: number): number {
  return 0.299 * r + 0.587 * g + 0.114 * b;
}

export function rgbaToLuminance(
  rgba: Readonly<Uint8ClampedArray | Uint8Array>,
  width: number,
  height: number,
): Float64Array {
  const count = width * height;
  const out = new Float64Array(count);
  const maxIndex = Math.min(count, Math.floor(rgba.length / 4));
  for (let i = 0; i < maxIndex; i += 1) {
    const base = i * 4;
    out[i] = rgbToLuminance(rgba[base] ?? 0, rgba[base + 1] ?? 0, rgba[base + 2] ?? 0);
  }
  return out;
}

export function computeMedicineBoxImageQualityFromLuminance(
  luminance: Readonly<Float64Array>,
  width: number,
  height: number,
): MedicineBoxImageQualityScores {
  const pixelCount = width * height;
  if (pixelCount === 0 || luminance.length < pixelCount) {
    return {
      sharpnessScore: 0,
      brightnessScore: 0,
      contrastScore: 0,
      overexposureScore: 0,
    };
  }

  let sum = 0;
  let sumSq = 0;
  let overexposed = 0;
  const laplacian: number[] = [];

  for (let y = 1; y < height - 1; y += 1) {
    for (let x = 1; x < width - 1; x += 1) {
      const idx = y * width + x;
      const center = luminance[idx] ?? 0;
      const left = luminance[idx - 1] ?? 0;
      const right = luminance[idx + 1] ?? 0;
      const up = luminance[idx - width] ?? 0;
      const down = luminance[idx + width] ?? 0;
      const lap = Math.abs(4 * center - left - right - up - down);
      laplacian.push(lap);
    }
  }

  for (let i = 0; i < pixelCount; i += 1) {
    const value = luminance[i] ?? 0;
    sum += value;
    sumSq += value * value;
    if (value >= MEDICINE_BOX_IMAGE_OVEREXPOSURE_LUMINANCE_THRESHOLD) {
      overexposed += 1;
    }
  }

  const mean = sum / pixelCount;
  const variance = Math.max(0, sumSq / pixelCount - mean * mean);
  const contrast = Math.sqrt(variance);

  let lapMean = 0;
  let lapVar = 0;
  if (laplacian.length > 0) {
    lapMean = laplacian.reduce((acc, v) => acc + v, 0) / laplacian.length;
    lapVar =
      laplacian.reduce((acc, v) => acc + (v - lapMean) * (v - lapMean), 0) / laplacian.length;
  }

  const sharpnessUnit = Math.min(1, lapVar / 500);
  const brightnessUnit = mean / 255;
  const contrastUnit = Math.min(1, contrast / 64);
  const overexposureUnit = overexposed / pixelCount;

  return {
    sharpnessScore: scoreFromUnitInterval(sharpnessUnit),
    brightnessScore: scoreFromUnitInterval(brightnessUnit),
    contrastScore: scoreFromUnitInterval(contrastUnit),
    overexposureScore: scoreFromUnitInterval(overexposureUnit),
  };
}

export function countMedicineBoxOcrDetectedLines(rawText: string): number {
  if (rawText.length === 0) {
    return 0;
  }
  return rawText
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0).length;
}

function isQualityScore(value: unknown): value is number {
  return (
    typeof value === 'number' &&
    Number.isSafeInteger(value) &&
    value >= 0 &&
    value <= MEDICINE_BOX_IMAGE_QUALITY_SCORE_MAX
  );
}

function isImageDimension(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0 && value <= MEDICINE_BOX_IMAGE_MAX_DIMENSION_PX;
}

function isImageBytes(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0 && value <= MEDICINE_BOX_IMAGE_MAX_BYTES;
}

function isOcrLineCount(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0;
}

function isDurationMs(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0;
}

function isMeasurementStatus(value: unknown): value is ImageQualityMeasurementStatus {
  return value === 'validated' || value === 'unavailable';
}

function hasAnyScoreKey(value: Record<string, unknown>): boolean {
  return IMAGE_QUALITY_SCORE_KEYS.some((key) => Object.hasOwn(value, key));
}

export function unavailableMedicineBoxImageQualityMeasure(
  durationMs: number,
  meta: Readonly<{ imageWidthPx?: number; imageHeightPx?: number; imageBytes?: number }> = {},
): MedicineBoxImageQualityMeasureResult {
  return {
    status: 'unavailable',
    imageWidthPx: meta.imageWidthPx ?? 0,
    imageHeightPx: meta.imageHeightPx ?? 0,
    imageBytes: meta.imageBytes ?? 0,
    durationMs: Math.max(0, Math.trunc(durationMs)),
  };
}

export function buildMedicineBoxRecognitionAttemptMetrics(input: {
  attemptId: string;
  measure: MedicineBoxImageQualityMeasureResult;
  ocrLineCount: number;
  ocrDurationMs: number;
}): MedicineBoxRecognitionAttemptMetrics {
  const core: RecognitionAttemptMetricsCore = {
    attemptId: input.attemptId,
    imageQualityMetricsSchemaVersion: MEDICINE_BOX_IMAGE_QUALITY_METRICS_SCHEMA_VERSION,
    imageQualityMeasurementStatus: input.measure.status,
    imageWidthPx: input.measure.imageWidthPx,
    imageHeightPx: input.measure.imageHeightPx,
    imageBytes: input.measure.imageBytes,
    ocrLineCount: input.ocrLineCount,
    imageQualityDurationMs: input.measure.durationMs,
    ocrDurationMs: input.ocrDurationMs,
  };
  if (input.measure.status === 'validated' && input.measure.scores) {
    return { ...core, ...input.measure.scores, imageQualityMeasurementStatus: 'validated' };
  }
  return { ...core, imageQualityMeasurementStatus: 'unavailable' };
}

export function validateMedicineBoxRecognitionAttemptMetrics(
  input: unknown,
): MedicineBoxRecognitionAttemptMetrics | DomainError {
  if (typeof input !== 'object' || input === null) {
    return scanTelemetryInvalid();
  }
  const value = input as Record<string, unknown>;
  if (typeof value.attemptId !== 'string' || !isMedicineBoxRecognitionAttemptId(value.attemptId)) {
    return scanTelemetryInvalid();
  }
  if (value.imageQualityMetricsSchemaVersion !== MEDICINE_BOX_IMAGE_QUALITY_METRICS_SCHEMA_VERSION) {
    return scanTelemetryInvalid();
  }
  if (!isMeasurementStatus(value.imageQualityMeasurementStatus)) {
    return scanTelemetryInvalid();
  }
  if (!isImageDimension(value.imageWidthPx) || !isImageDimension(value.imageHeightPx)) {
    return scanTelemetryInvalid();
  }
  if (!isImageBytes(value.imageBytes)) {
    return scanTelemetryInvalid();
  }
  if (!isOcrLineCount(value.ocrLineCount)) {
    return scanTelemetryInvalid();
  }
  if (!isDurationMs(value.imageQualityDurationMs) || !isDurationMs(value.ocrDurationMs)) {
    return scanTelemetryInvalid();
  }

  const core: RecognitionAttemptMetricsCore = {
    attemptId: value.attemptId,
    imageQualityMetricsSchemaVersion: MEDICINE_BOX_IMAGE_QUALITY_METRICS_SCHEMA_VERSION,
    imageQualityMeasurementStatus: value.imageQualityMeasurementStatus,
    imageWidthPx: value.imageWidthPx,
    imageHeightPx: value.imageHeightPx,
    imageBytes: value.imageBytes,
    ocrLineCount: value.ocrLineCount,
    imageQualityDurationMs: value.imageQualityDurationMs,
    ocrDurationMs: value.ocrDurationMs,
  };

  if (value.imageQualityMeasurementStatus === 'unavailable') {
    if (hasAnyScoreKey(value)) {
      return scanTelemetryInvalid();
    }
    return { ...core, imageQualityMeasurementStatus: 'unavailable' };
  }

  if (!isQualityScore(value.sharpnessScore)) {
    return scanTelemetryInvalid();
  }
  if (!isQualityScore(value.brightnessScore)) {
    return scanTelemetryInvalid();
  }
  if (!isQualityScore(value.contrastScore)) {
    return scanTelemetryInvalid();
  }
  if (!isQualityScore(value.overexposureScore)) {
    return scanTelemetryInvalid();
  }
  return {
    ...core,
    imageQualityMeasurementStatus: 'validated',
    sharpnessScore: value.sharpnessScore,
    brightnessScore: value.brightnessScore,
    contrastScore: value.contrastScore,
    overexposureScore: value.overexposureScore,
  };
}

export const RECOGNITION_ATTEMPT_METRIC_KEYS = [
  'attemptId',
  'imageQualityMetricsSchemaVersion',
  'imageQualityMeasurementStatus',
  'imageWidthPx',
  'imageHeightPx',
  'imageBytes',
  'sharpnessScore',
  'brightnessScore',
  'contrastScore',
  'overexposureScore',
  'ocrLineCount',
  'imageQualityDurationMs',
  'ocrDurationMs',
] as const;

export const RECOGNITION_ATTEMPT_METRIC_OPTIONAL_KEYS = [...IMAGE_QUALITY_SCORE_KEYS] as const;