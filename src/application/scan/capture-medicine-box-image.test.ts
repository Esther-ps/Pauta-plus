import { describe, expect, it, vi } from 'vitest';
import type { MedicineBoxImagePort } from '../../domain/scan/medicine-box-image-port.js';
import { scanPermissionDenied } from '../../domain/errors/catalog.js';
import { PRIVACY_PURPOSE_VERSION } from '../consent/privacy-purpose.js';
import { createFakeConsentRepository, grantedConsent } from '../products/test-fakes.js';
import { MEDICINE_BOX_RECOGNITION_METRICS_FIXTURE } from '../../domain/scan/medicine-box-recognition-metrics-fixture.js';
import { captureMedicineBoxImage } from './capture-medicine-box-image.js';

function createPort(overrides: Partial<MedicineBoxImagePort> = {}): MedicineBoxImagePort {
  return {
    recognitionAvailable: overrides.recognitionAvailable ?? (() => true),
    capture:
      overrides.capture ??
      (async () => ({
        outcome: 'captured',
        value: { handle: { id: 'h1' }, previewUri: 'file://preview' },
      })),
    recognize:
      overrides.recognize ??
      (async () => ({
        outcome: 'recognized',
        rawText: 'text',
        barcodeReadings: [],
        metrics: MEDICINE_BOX_RECOGNITION_METRICS_FIXTURE,
      })),
    discard: overrides.discard ?? vi.fn(async () => undefined),
  };
}

describe('captureMedicineBoxImage', () => {
  it('returns consent.required without capturing', async () => {
    const capture = vi.fn();
    const result = await captureMedicineBoxImage(
      {
        consent: createFakeConsentRepository(null),
        medicineBoxImage: createPort({ capture }),
      },
      { source: 'camera' },
    );

    expect(result).toEqual({ ok: false, kind: 'CONFLICT', code: 'consent.required' });
    expect(capture).not.toHaveBeenCalled();
  });

  it('returns scan.permission_denied and keeps manual register available', async () => {
    const result = await captureMedicineBoxImage(
      {
        consent: createFakeConsentRepository(grantedConsent(PRIVACY_PURPOSE_VERSION)),
        medicineBoxImage: createPort({
          async capture() {
            return { outcome: 'denied', error: scanPermissionDenied() };
          },
        }),
      },
      { source: 'gallery' },
    );

    expect(result).toEqual({
      ok: false,
      kind: 'VALIDATION',
      code: 'scan.permission_denied',
    });
  });

  it('treats picker cancel as not an error and discards nothing new', async () => {
    const discard = vi.fn();
    const result = await captureMedicineBoxImage(
      {
        consent: createFakeConsentRepository(grantedConsent(PRIVACY_PURPOSE_VERSION)),
        medicineBoxImage: createPort({
          async capture() {
            return { outcome: 'cancelled' };
          },
          discard,
        }),
      },
      { source: 'gallery' },
    );

    expect(result).toEqual({ cancelled: true });
    expect(discard).not.toHaveBeenCalled();
  });
});