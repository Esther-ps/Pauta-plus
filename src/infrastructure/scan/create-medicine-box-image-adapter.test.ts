import { beforeEach, describe, expect, it, vi } from 'vitest';

const { getPlatform, captureMedicineBoxPhoto, recognize, discard } = vi.hoisted(() => ({
  getPlatform: vi.fn(() => 'android'),
  captureMedicineBoxPhoto: vi.fn(),
  recognize: vi.fn(),
  discard: vi.fn(),
}));

vi.mock('@capacitor/core', () => ({
  Capacitor: {
    getPlatform: getPlatform,
  },
}));

vi.mock('../../platform/scan/capacitor-medicine-box-camera.js', () => ({
  captureMedicineBoxPhoto,
  isMedicineBoxCameraCaptureError: (result: { outcome: string }) => result.outcome !== 'captured',
}));

vi.mock('../../platform/scan/medicine-box-recognizer-plugin.js', () => ({
  MedicineBoxRecognizer: {
    recognize,
    discard,
  },
}));

import { createMedicineBoxImageAdapter } from './create-medicine-box-image-adapter.js';

describe('createMedicineBoxImageAdapter', () => {
  beforeEach(() => {
    getPlatform.mockReturnValue('android');
    captureMedicineBoxPhoto.mockReset();
    recognize.mockReset();
    discard.mockReset();
  });

  it('maps a native failure to scan.unavailable without the path', async () => {
    captureMedicineBoxPhoto.mockResolvedValue({
      outcome: 'captured',
      filePath: '/secret/data/user/0/cache/scan.jpg',
      previewUri: 'file://preview',
    });
    recognize.mockRejectedValue(new Error('mlkit failed'));

    const adapter = createMedicineBoxImageAdapter();
    const captured = await adapter.capture('camera');
    if (captured.outcome !== 'captured') {
      throw new Error('expected capture');
    }

    const result = await adapter.recognize(captured.value.handle);
    expect(result).toEqual({
      outcome: 'failed',
      error: { kind: 'UNAVAILABLE', code: 'scan.unavailable' },
    });
    expect(JSON.stringify(result)).not.toContain('/secret/data');
    expect(JSON.stringify(result)).not.toContain('scan.jpg');
  });

  it('rejects a second concurrent recognition with scan.busy', async () => {
    captureMedicineBoxPhoto
      .mockResolvedValueOnce({
        outcome: 'captured',
        filePath: '/cache/a.jpg',
        previewUri: 'file://a',
      })
      .mockResolvedValueOnce({
        outcome: 'captured',
        filePath: '/cache/b.jpg',
        previewUri: 'file://b',
      });

    let releaseFirst!: () => void;
    const firstStarted = new Promise<void>((resolve) => {
      recognize.mockImplementationOnce(
        () =>
          new Promise((resolveRecognize) => {
            releaseFirst = () => resolveRecognize({ rawText: 'Producto A' });
            resolve();
          }),
      );
    });

    const adapter = createMedicineBoxImageAdapter();
    const first = await adapter.capture('camera');
    const second = await adapter.capture('camera');
    if (first.outcome !== 'captured' || second.outcome !== 'captured') {
      throw new Error('expected two captures');
    }

    const inFlight = adapter.recognize(first.value.handle);
    await firstStarted;

    const concurrent = await adapter.recognize(second.value.handle);
    expect(concurrent).toEqual({
      outcome: 'failed',
      error: { kind: 'CONFLICT', code: 'scan.busy' },
    });

    releaseFirst();
    await expect(inFlight).resolves.toEqual({
      outcome: 'recognized',
      rawText: 'Producto A',
    });
  });
});