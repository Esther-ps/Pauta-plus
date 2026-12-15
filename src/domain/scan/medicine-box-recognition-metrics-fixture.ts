import type { MedicineBoxRecognitionAttemptMetrics } from './medicine-box-image-quality.js';
import { MEDICINE_BOX_IMAGE_QUALITY_METRICS_SCHEMA_VERSION } from './medicine-box-image-quality.js';

const SHARED = {
  attemptId: '11111111-1111-4111-8111-111111111111',
  imageQualityMetricsSchemaVersion: MEDICINE_BOX_IMAGE_QUALITY_METRICS_SCHEMA_VERSION,
  imageWidthPx: 640,
  imageHeightPx: 480,
  imageBytes: 48_000,
  ocrLineCount: 6,
  imageQualityDurationMs: 18,
  ocrDurationMs: 40,
} as const;

/** Métricas con puntuaciones validadas (schema v2). */
export const MEDICINE_BOX_RECOGNITION_METRICS_FIXTURE: MedicineBoxRecognitionAttemptMetrics = {
  ...SHARED,
  imageQualityMeasurementStatus: 'validated',
  sharpnessScore: 900,
  brightnessScore: 4200,
  contrastScore: 3100,
  overexposureScore: 120,
};

export const MEDICINE_BOX_RECOGNITION_METRICS_UNAVAILABLE_FIXTURE: MedicineBoxRecognitionAttemptMetrics = {
  attemptId: SHARED.attemptId,
  imageQualityMetricsSchemaVersion: SHARED.imageQualityMetricsSchemaVersion,
  imageQualityMeasurementStatus: 'unavailable',
  imageWidthPx: 0,
  imageHeightPx: 0,
  imageBytes: SHARED.imageBytes,
  ocrLineCount: 0,
  imageQualityDurationMs: 9,
  ocrDurationMs: 35,
};