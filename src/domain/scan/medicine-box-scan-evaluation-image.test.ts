import { describe, expect, it } from 'vitest';
import { MEDICINE_BOX_RECOGNITION_METRICS_FIXTURE } from './medicine-box-recognition-metrics-fixture.js';
import {
  EVALUATION_IMAGE_CAPTURE_JSON_MAX_BYTES,
  EVALUATION_IMAGE_TEST_JPEG_DATA_URL,
  buildMedicineBoxScanEvaluationImagePayload,
  estimatePostHogEvaluationCaptureUtf8Bytes,
  isEvaluationImageDataUrl,
  validateMedicineBoxScanEvaluationImagePayload,
} from './medicine-box-scan-evaluation-image.js';

describe('medicine-box-scan-evaluation-image', () => {
  it('acepta un data URL JPEG válido y estima el JSON bajo el tope de la PoC', () => {
    expect(isEvaluationImageDataUrl(EVALUATION_IMAGE_TEST_JPEG_DATA_URL)).toBe(true);
    const payload = buildMedicineBoxScanEvaluationImagePayload({
      metrics: MEDICINE_BOX_RECOGNITION_METRICS_FIXTURE,
      evaluationImageDataUrl: EVALUATION_IMAGE_TEST_JPEG_DATA_URL,
      evaluationImageEncodedBytes: 200,
      outcome: 'failed',
      errorCode: 'scan.text_missing',
      captureSource: 'camera',
    });
    expect('kind' in payload).toBe(false);
    if ('kind' in payload) {
      return;
    }
    expect(estimatePostHogEvaluationCaptureUtf8Bytes(payload)).toBeLessThan(EVALUATION_IMAGE_CAPTURE_JSON_MAX_BYTES);
    const validated = validateMedicineBoxScanEvaluationImagePayload(payload);
    expect('kind' in validated).toBe(false);
    if (!('kind' in validated)) {
      expect(validated.attemptId).toBe(MEDICINE_BOX_RECOGNITION_METRICS_FIXTURE.attemptId);
    }
  });

  it('rechaza base64 sin prefijo data URL (no inspeccionable en PostHog)', () => {
    const payload = buildMedicineBoxScanEvaluationImagePayload({
      metrics: MEDICINE_BOX_RECOGNITION_METRICS_FIXTURE,
      evaluationImageDataUrl: 'YWJjZGVm',
      evaluationImageEncodedBytes: 4,
      outcome: 'succeeded',
    });
    expect(payload).toMatchObject({ kind: 'VALIDATION', code: 'scan.evaluation_image_invalid' });
  });
});