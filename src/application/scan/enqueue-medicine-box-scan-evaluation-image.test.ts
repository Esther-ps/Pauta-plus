import { describe, expect, it, vi } from 'vitest';
import { MEDICINE_BOX_RECOGNITION_METRICS_FIXTURE } from '../../domain/scan/medicine-box-recognition-metrics-fixture.js';
import { EVALUATION_IMAGE_TEST_JPEG_DATA_URL } from '../../domain/scan/medicine-box-scan-evaluation-image.js';
import { enqueueMedicineBoxScanEvaluationImage } from './enqueue-medicine-box-scan-evaluation-image.js';
import * as recordModule from './record-medicine-box-scan-evaluation-image.js';

const evaluationPrepared = {
  evaluationImageDataUrl: EVALUATION_IMAGE_TEST_JPEG_DATA_URL,
  evaluationImageEncodedBytes: 512,
};

describe('enqueueMedicineBoxScanEvaluationImage', () => {
  it('records the same outcome and errorCode passed from attempt telemetry', async () => {
    const record = vi.spyOn(recordModule, 'recordMedicineBoxScanEvaluationImage').mockResolvedValue({
      ok: true,
      value: undefined,
    });

    enqueueMedicineBoxScanEvaluationImage(
      {
        evaluationImage: { record: async () => ({ ok: true, value: undefined }) },
        scanEvaluationImagesEnabled: true,
        isScanTelemetryConsentGranted: async () => true,
        isScanEvaluationImageConsentGranted: async () => true,
      },
      {
        metrics: MEDICINE_BOX_RECOGNITION_METRICS_FIXTURE,
        outcome: 'failed',
        errorCode: 'scan.text_missing',
        captureSource: 'camera',
        evaluationImagePrepared: evaluationPrepared,
      },
    );

    await vi.waitFor(() => expect(record).toHaveBeenCalledTimes(1));
    expect(record.mock.calls[0]?.[1]).toMatchObject({
      outcome: 'failed',
      errorCode: 'scan.text_missing',
      captureSource: 'camera',
      evaluationImageDataUrl: evaluationPrepared.evaluationImageDataUrl,
    });
  });
});