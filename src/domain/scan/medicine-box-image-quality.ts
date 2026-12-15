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

export type MedicineBoxImageQualityScores = Readonly<{
  sharpnessScore: number;
  brightnessScore: number;
  contrastScore: number;
  overexposureScore: number;
}>;

export type MedicineBoxRecognitionAttemptMetrics = MedicineBoxImageQualityScores &
  Readonly<{
    attemptId: string;
    imageWidthPx: number;
    imageHeightPx: number;
    imageBytes: number;
    ocrLineCount: number;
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

/**
 * Convierte RGBA contigua a luminancia 0..255 por píxel (misma longitud que width*height).
 */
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

/**
 * Nitidez (varianza del laplaciano), luminosidad media, contraste (desviación típica) y fracción sobreexpuesta.
 */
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
  if (!isImageDimension(value.imageWidthPx) || !isImageDimension(value.imageHeightPx)) {
    return scanTelemetryInvalid();
  }
  if (!isImageBytes(value.imageBytes)) {
    return scanTelemetryInvalid();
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
  if (!isOcrLineCount(value.ocrLineCount)) {
    return scanTelemetryInvalid();
  }
  return {
    attemptId: value.attemptId,
    imageWidthPx: value.imageWidthPx,
    imageHeightPx: value.imageHeightPx,
    imageBytes: value.imageBytes,
    sharpnessScore: value.sharpnessScore,
    brightnessScore: value.brightnessScore,
    contrastScore: value.contrastScore,
    overexposureScore: value.overexposureScore,
    ocrLineCount: value.ocrLineCount,
  };
}

type MedicineBoxImageFileMeta = Readonly<{
  imageWidthPx: number;
  imageHeightPx: number;
  imageBytes: number;
}>;

export function buildMedicineBoxRecognitionAttemptMetrics(
  attemptId: string,
  snapshot: Readonly<Partial<MedicineBoxImageFileMeta> & MedicineBoxImageQualityScores> | null,
  ocrLineCount: number,
): MedicineBoxRecognitionAttemptMetrics {
  const base = snapshot ?? {
    imageWidthPx: 0,
    imageHeightPx: 0,
    imageBytes: 0,
    sharpnessScore: 0,
    brightnessScore: 0,
    contrastScore: 0,
    overexposureScore: 0,
  };
  return {
    attemptId,
    imageWidthPx: base.imageWidthPx ?? 0,
    imageHeightPx: base.imageHeightPx ?? 0,
    imageBytes: base.imageBytes ?? 0,
    sharpnessScore: base.sharpnessScore,
    brightnessScore: base.brightnessScore,
    contrastScore: base.contrastScore,
    overexposureScore: base.overexposureScore,
    ocrLineCount,
  };
}

export const RECOGNITION_ATTEMPT_METRIC_KEYS = [
  'attemptId',
  'imageWidthPx',
  'imageHeightPx',
  'imageBytes',
  'sharpnessScore',
  'brightnessScore',
  'contrastScore',
  'overexposureScore',
  'ocrLineCount',
] as const;