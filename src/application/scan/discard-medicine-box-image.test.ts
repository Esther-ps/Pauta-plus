import { describe, expect, it } from 'vitest';
import { PRIVACY_PURPOSE_VERSION } from '../consent/privacy-purpose.js';
import type {
  MedicineBoxImageHandle,
  MedicineBoxImagePort,
} from '../../domain/scan/medicine-box-image-port.js';
import { createFakeConsentRepository, grantedConsent } from '../products/test-fakes.js';
import { discardMedicineBoxImage } from './discard-medicine-box-image.js';
import { recognizeMedicineBox } from './recognize-medicine-box.js';

const handle: MedicineBoxImageHandle = { id: 'capture-1' };

function createTrackingPort(): MedicineBoxImagePort & { discardCalls: MedicineBoxImageHandle[] } {
  const discardCalls: MedicineBoxImageHandle[] = [];
  return {
    discardCalls,
    recognitionAvailable: () => true,
    async capture() {
      return {
        outcome: 'captured',
        value: { handle, previewUri: 'file://preview' },
      };
    },
    async recognize() {
      return {
        outcome: 'recognized',
        rawText: 'ASPIRINA C\n400 mg\n30 comprimidos',
        metrics: {
          attemptId: '22222222-2222-4222-8222-222222222222',
          imageWidthPx: 1,
          imageHeightPx: 1,
          imageBytes: 1,
          sharpnessScore: 0,
          brightnessScore: 0,
          contrastScore: 0,
          overexposureScore: 0,
          ocrLineCount: 3,
        },
      };
    },
    async discard(discardHandle) {
      discardCalls.push(discardHandle);
    },
  };
}

describe('discardMedicineBoxImage', () => {
  it('discards the handle on retake cancel and after recognize', async () => {
    const port = createTrackingPort();

    const explicit = await discardMedicineBoxImage(
      { consent: createFakeConsentRepository(grantedConsent(PRIVACY_PURPOSE_VERSION)), medicineBoxImage: port },
      { handle },
    );
    expect(explicit).toEqual({ ok: true, value: undefined });
    expect(port.discardCalls).toHaveLength(1);

    const afterRecognize = await recognizeMedicineBox(
      {
        consent: createFakeConsentRepository(grantedConsent(PRIVACY_PURPOSE_VERSION)),
        medicineBoxImage: port,
        clock: () => new Date(1_000),
      },
      { handle: { id: 'capture-2' } },
    );
    expect(afterRecognize.ok).toBe(true);
    expect(port.discardCalls).toHaveLength(2);
    expect(port.discardCalls[1]).toEqual({ id: 'capture-2' });
  });

  it('discards the temporary file even when consent is no longer active', async () => {
    const port = createTrackingPort();
    const result = await discardMedicineBoxImage(
      {
        consent: createFakeConsentRepository(null),
        medicineBoxImage: port,
      },
      { handle },
    );

    expect(result).toEqual({ ok: true, value: undefined });
    expect(port.discardCalls).toEqual([handle]);
  });
});