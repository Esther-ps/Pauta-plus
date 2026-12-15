import type { MedicineBoxRecognitionAttemptMetrics } from './medicine-box-image-quality.js';

/** Valores ficticios para pruebas automatizadas; no representan una captura real. */
export const MEDICINE_BOX_RECOGNITION_METRICS_FIXTURE: MedicineBoxRecognitionAttemptMetrics = {
  attemptId: '11111111-1111-4111-8111-111111111111',
  imageWidthPx: 640,
  imageHeightPx: 480,
  imageBytes: 48_000,
  sharpnessScore: 900,
  brightnessScore: 4200,
  contrastScore: 3100,
  overexposureScore: 120,
  ocrLineCount: 6,
};