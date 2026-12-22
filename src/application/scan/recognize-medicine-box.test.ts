import { describe, expect, it } from 'vitest';
import { PRIVACY_PURPOSE_VERSION } from '../consent/privacy-purpose.js';
import { scanTextMissing } from '../../domain/errors/catalog.js';
import type {
  MedicineBoxImageHandle,
  MedicineBoxImagePort,
} from '../../domain/scan/medicine-box-image-port.js';
import { createFakeConsentRepository, grantedConsent } from '../products/test-fakes.js';
import { MEDICINE_BOX_RECOGNITION_METRICS_FIXTURE } from '../../domain/scan/medicine-box-recognition-metrics-fixture.js';
import { EVALUATION_IMAGE_TEST_JPEG_DATA_URL } from '../../domain/scan/medicine-box-scan-evaluation-image.js';
import { recognizeMedicineBox } from './recognize-medicine-box.js';

const evaluationPrepared = {
  evaluationImageDataUrl: EVALUATION_IMAGE_TEST_JPEG_DATA_URL,
  evaluationImageEncodedBytes: 512,
};

const handle: MedicineBoxImageHandle = { id: 'capture-1' };
const rawText = 'ASPIRINA C\n400 mg\n30 comprimidos';

function createPort(
  recognize: MedicineBoxImagePort['recognize'],
): MedicineBoxImagePort & { discardCalls: MedicineBoxImageHandle[] } {
  const discardCalls: MedicineBoxImageHandle[] = [];
  return {
    discardCalls,
    recognitionAvailable: () => true,
    async capture() {
      return { outcome: 'captured', value: { handle, previewUri: 'file://preview' } };
    },
    recognize,
    async discard(discardHandle) {
      discardCalls.push(discardHandle);
    },
  };
}

describe('recognizeMedicineBox', () => {
  it('uses ocr duration from adapter metrics only', async () => {
    const port = createPort(async () => ({
      outcome: 'recognized',
      rawText,
      barcodeReadings: [],
      metrics: { ...MEDICINE_BOX_RECOGNITION_METRICS_FIXTURE, ocrDurationMs: 42 },
    }));

    const result = await recognizeMedicineBox(
      {
        consent: createFakeConsentRepository(grantedConsent(PRIVACY_PURPOSE_VERSION)),
        medicineBoxImage: port,
        clock: () => new Date(1_000),
      },
      { handle },
    );

    expect(result).toMatchObject({ ok: true, value: { ocrDurationMs: 42 } });
    expect(port.discardCalls).toEqual([handle]);
  });

  it('returns recognition metrics when recognition fails', async () => {
    const port = createPort(async () => ({
      outcome: 'failed',
      error: scanTextMissing(),
      metrics: MEDICINE_BOX_RECOGNITION_METRICS_FIXTURE,
    }));

    const result = await recognizeMedicineBox(
      {
        consent: createFakeConsentRepository(grantedConsent(PRIVACY_PURPOSE_VERSION)),
        medicineBoxImage: port,
        clock: () => new Date(1_000),
      },
      { handle },
    );

    expect(result).toEqual({
      ok: false,
      kind: 'VALIDATION',
      code: 'scan.text_missing',
      recognitionMetrics: MEDICINE_BOX_RECOGNITION_METRICS_FIXTURE,
      evaluationImagePrepared: null,
    });
    expect(port.discardCalls).toEqual([handle]);
  });

  it('succeeds with barcode national code when OCR text is missing', async () => {
    const port = createPort(async () => ({
      outcome: 'recognized',
      rawText: '',
      barcodeReadings: [
        {
          format: 'ean_13',
          rawValue: '8470007289791',
        },
      ],
      metrics: MEDICINE_BOX_RECOGNITION_METRICS_FIXTURE,
    }));

    const result = await recognizeMedicineBox(
      {
        consent: createFakeConsentRepository(grantedConsent(PRIVACY_PURPOSE_VERSION)),
        medicineBoxImage: port,
        clock: () => new Date(1_000),
      },
      { handle },
    );

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.value.label.nationalCode).toBe('728979');
      expect(result.value.label.lines).toEqual([]);
    }
  });

  it('preserves evaluationImagePrepared when recognition fails', async () => {
    const port = createPort(async () => ({
      outcome: 'failed',
      error: scanTextMissing(),
      metrics: MEDICINE_BOX_RECOGNITION_METRICS_FIXTURE,
      evaluationImagePrepared: evaluationPrepared,
    }));

    const result = await recognizeMedicineBox(
      {
        consent: createFakeConsentRepository(grantedConsent(PRIVACY_PURPOSE_VERSION)),
        medicineBoxImage: port,
        clock: () => new Date(1_000),
      },
      { handle },
    );

    expect(result).toMatchObject({
      ok: false,
      code: 'scan.text_missing',
      evaluationImagePrepared: evaluationPrepared,
    });
  });
});
