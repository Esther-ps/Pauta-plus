import { beforeEach, describe, expect, it, vi } from 'vitest';
import { prepareMedicineBoxEvaluationImageCaptureIfAllowed } from '../../application/scan/prepare-medicine-box-evaluation-image-capture.js';

const { getPlatform, captureMedicineBoxPhoto, recognize, discard, cancelActiveRecognition } = vi.hoisted(
  () => ({
    getPlatform: vi.fn(() => 'android'),
    captureMedicineBoxPhoto: vi.fn(),
    recognize: vi.fn(),
    discard: vi.fn(),
    cancelActiveRecognition: vi.fn(async () => undefined),
  }),
);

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
    cancelActiveRecognition,
  },
}));

const defaultQualityMeasure = vi.fn(async () => ({
  status: 'validated' as const,
  imageWidthPx: 640,
  imageHeightPx: 480,
  imageBytes: 12_000,
  durationMs: 6,
  scores: {
    sharpnessScore: 800,
    brightnessScore: 4200,
    contrastScore: 2500,
    overexposureScore: 100,
  },
}));

vi.mock('./measure-medicine-box-image-quality.js', () => ({
  measureMedicineBoxImageQualityBounded: async (
    filePath: string,
    _timeoutMs?: number,
    measure?: (path: string) => ReturnType<typeof defaultQualityMeasure>,
  ) => {
    if (measure) {
      try {
        return await measure(filePath);
      } catch {
        return { status: 'unavailable' as const, durationMs: 0 };
      }
    }
    return defaultQualityMeasure();
  },
}));

import {
  MEDICINE_BOX_CAPTURE_MAX_HEIGHT,
  MEDICINE_BOX_CAPTURE_MAX_WIDTH,
  MEDICINE_BOX_CAPTURE_QUALITY,
  MEDICINE_BOX_OCR_RECOGNITION_TIMEOUT_MS,
} from '../../domain/scan/medicine-box-ocr-guardrails.js';
import { createMedicineBoxImageAdapter } from './create-medicine-box-image-adapter.js';

describe('createMedicineBoxImageAdapter', () => {
  beforeEach(() => {
    getPlatform.mockReturnValue('android');
    captureMedicineBoxPhoto.mockReset();
    recognize.mockReset();
    discard.mockReset();
    cancelActiveRecognition.mockReset();
    cancelActiveRecognition.mockResolvedValue(undefined);
    vi.useRealTimers();
  });

  it('en iOS el reconocimiento está disponible y captura', async () => {
    getPlatform.mockReturnValue('ios');
    captureMedicineBoxPhoto.mockResolvedValue({
      outcome: 'captured',
      filePath: '/tmp/ios-box.jpg',
      previewUri: 'file://ios-box',
    });
    const adapter = createMedicineBoxImageAdapter();

    expect(adapter.recognitionAvailable()).toBe(true);
    const captured = await adapter.capture('camera');
    expect(captureMedicineBoxPhoto).toHaveBeenCalledWith('camera', {
      width: MEDICINE_BOX_CAPTURE_MAX_WIDTH,
      height: MEDICINE_BOX_CAPTURE_MAX_HEIGHT,
      quality: MEDICINE_BOX_CAPTURE_QUALITY,
    });
    expect(captured.outcome).toBe('captured');
  });

  it('en Android el reconocimiento sigue disponible', async () => {
    getPlatform.mockReturnValue('android');
    captureMedicineBoxPhoto.mockResolvedValue({
      outcome: 'captured',
      filePath: '/tmp/android-box.jpg',
      previewUri: 'file://android-box',
    });
    const adapter = createMedicineBoxImageAdapter();

    expect(adapter.recognitionAvailable()).toBe(true);
    const captured = await adapter.capture('gallery');
    expect(captureMedicineBoxPhoto).toHaveBeenCalledWith('gallery', {
      width: MEDICINE_BOX_CAPTURE_MAX_WIDTH,
      height: MEDICINE_BOX_CAPTURE_MAX_HEIGHT,
      quality: MEDICINE_BOX_CAPTURE_QUALITY,
    });
    expect(captured.outcome).toBe('captured');
  });

  it('en la web el reconocimiento no está disponible', async () => {
    getPlatform.mockReturnValue('web');
    const adapter = createMedicineBoxImageAdapter();

    expect(adapter.recognitionAvailable()).toBe(false);
    await expect(adapter.capture('camera')).resolves.toEqual({
      outcome: 'denied',
      error: { kind: 'UNAVAILABLE', code: 'scan.unavailable' },
    });
    expect(captureMedicineBoxPhoto).not.toHaveBeenCalled();

    await expect(adapter.recognize({ id: 'ausente' })).resolves.toEqual({
      outcome: 'failed',
      error: { kind: 'UNAVAILABLE', code: 'scan.unavailable' },
    });
    expect(recognize).not.toHaveBeenCalled();
  });

  it('en iOS no prepara imagen de evaluación', async () => {
    getPlatform.mockReturnValue('ios');
    captureMedicineBoxPhoto.mockResolvedValue({
      outcome: 'captured',
      filePath: '/tmp/ios-eval.jpg',
      previewUri: 'file://ios-eval',
    });
    recognize.mockResolvedValue({ rawText: 'Caja de prueba' });
    const prepareBounded = vi.fn(async () => ({
      evaluationImageDataUrl: 'data:image/jpeg;base64,AA==',
      evaluationImageEncodedBytes: 4,
    }));
    const adapter = createMedicineBoxImageAdapter({
      prepareEvaluationImageCaptureIfAllowed: (filePath) =>
        prepareMedicineBoxEvaluationImageCaptureIfAllowed(
          {
            scanEvaluationImagesEnabled: false,
            isPostHogConfigured: () => true,
            isScanTelemetryConsentGranted: async () => true,
            isScanEvaluationImageConsentGranted: async () => true,
            prepareBounded,
          },
          filePath,
        ),
    });

    const captured = await adapter.capture('camera');
    if (captured.outcome !== 'captured') {
      throw new Error('expected capture');
    }
    const result = await adapter.recognize(captured.value.handle);

    expect(prepareBounded).not.toHaveBeenCalled();
    expect(result).toMatchObject({ outcome: 'recognized', evaluationImagePrepared: null });
    expect(JSON.stringify(result)).not.toContain('base64');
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
    expect(result).toMatchObject({
      outcome: 'failed',
      error: { kind: 'UNAVAILABLE', code: 'scan.unavailable' },
      metrics: expect.objectContaining({ ocrLineCount: 0 }),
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
    await expect(inFlight).resolves.toMatchObject({
      outcome: 'recognized',
      rawText: 'Producto A',
      metrics: expect.objectContaining({ ocrLineCount: expect.any(Number) }),
    });
  });

  it('returns scan.busy for a second recognition while native work continues after js timeout', async () => {
    vi.useFakeTimers();
    captureMedicineBoxPhoto
      .mockResolvedValueOnce({
        outcome: 'captured',
        filePath: '/cache/slow-a.jpg',
        previewUri: 'file://slow-a',
      })
      .mockResolvedValueOnce({
        outcome: 'captured',
        filePath: '/cache/slow-b.jpg',
        previewUri: 'file://slow-b',
      });

    let settleFirst!: (value: { rawText: string }) => void;
    recognize.mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          settleFirst = resolve;
        }),
    );
    recognize.mockResolvedValueOnce({ rawText: 'Producto B' });

    const adapter = createMedicineBoxImageAdapter();
    const firstCapture = await adapter.capture('camera');
    const secondCapture = await adapter.capture('camera');
    if (firstCapture.outcome !== 'captured' || secondCapture.outcome !== 'captured') {
      throw new Error('expected two captures');
    }

    const firstRecognition = adapter.recognize(firstCapture.value.handle);
    await vi.advanceTimersByTimeAsync(MEDICINE_BOX_OCR_RECOGNITION_TIMEOUT_MS + 1);
    await expect(firstRecognition).resolves.toMatchObject({
      outcome: 'failed',
      error: { kind: 'UNAVAILABLE', code: 'scan.recognition_timeout' },
      metrics: expect.objectContaining({ ocrLineCount: 0 }),
    });
    expect(cancelActiveRecognition).toHaveBeenCalledTimes(1);

    const blocked = await adapter.recognize(secondCapture.value.handle);
    expect(blocked).toEqual({
      outcome: 'failed',
      error: { kind: 'CONFLICT', code: 'scan.busy' },
    });

    settleFirst({ rawText: 'Producto A tardío' });
  await vi.waitFor(async () => {
      const afterDrain = await adapter.recognize(secondCapture.value.handle);
      expect(afterDrain).toMatchObject({
        outcome: 'recognized',
        rawText: 'Producto B',
        metrics: expect.objectContaining({ ocrLineCount: expect.any(Number) }),
      });
    });
    vi.useRealTimers();
  });

  it('returns scan.recognition_timeout on js timeout and cancels native recognition', async () => {
    vi.useFakeTimers();
    captureMedicineBoxPhoto.mockResolvedValue({
      outcome: 'captured',
      filePath: '/cache/slow.jpg',
      previewUri: 'file://slow',
    });
    recognize.mockImplementation(() => new Promise(() => undefined));

    const adapter = createMedicineBoxImageAdapter();
    const captured = await adapter.capture('camera');
    if (captured.outcome !== 'captured') {
      throw new Error('expected capture');
    }

    const pending = adapter.recognize(captured.value.handle);
    await vi.advanceTimersByTimeAsync(MEDICINE_BOX_OCR_RECOGNITION_TIMEOUT_MS + 1);
    const result = await pending;

    expect(result).toMatchObject({
      outcome: 'failed',
      error: { kind: 'UNAVAILABLE', code: 'scan.recognition_timeout' },
      metrics: expect.objectContaining({ ocrLineCount: 0 }),
    });
    expect(cancelActiveRecognition).toHaveBeenCalledTimes(1);
    vi.useRealTimers();
  });

  it('maps native cancellation to scan.unavailable, not recognition_timeout', async () => {
    captureMedicineBoxPhoto.mockResolvedValue({
      outcome: 'captured',
      filePath: '/cache/cancel.jpg',
      previewUri: 'file://cancel',
    });
    recognize.mockRejectedValue(new Error('Recognition cancelled'));

    const adapter = createMedicineBoxImageAdapter();
    const captured = await adapter.capture('camera');
    if (captured.outcome !== 'captured') {
      throw new Error('expected capture');
    }

    const result = await adapter.recognize(captured.value.handle);
    expect(result).toMatchObject({
      outcome: 'failed',
      error: { kind: 'UNAVAILABLE', code: 'scan.unavailable' },
      metrics: expect.objectContaining({ ocrLineCount: 0 }),
    });
    expect(cancelActiveRecognition).not.toHaveBeenCalled();
  });

  it('returns recognized when OCR text is empty but pharma barcode is valid', async () => {
    captureMedicineBoxPhoto.mockResolvedValue({
      outcome: 'captured',
      filePath: '/cache/barcode-only.jpg',
      previewUri: 'file://barcode-only',
    });
    recognize.mockResolvedValueOnce({
      rawText: '',
      barcodes: [{ format: 'ean_13', rawValue: '8470007289791' }],
    });

    const adapter = createMedicineBoxImageAdapter();
    const captured = await adapter.capture('camera');
    if (captured.outcome !== 'captured') {
      throw new Error('expected capture');
    }

    const result = await adapter.recognize(captured.value.handle);
    expect(result).toMatchObject({
      outcome: 'recognized',
      rawText: '',
      barcodeReadings: [{ format: 'ean_13', rawValue: '8470007289791' }],
    });
  });

  it('fails scan.text_missing when OCR and barcode lack pharma national code', async () => {
    captureMedicineBoxPhoto.mockResolvedValue({
      outcome: 'captured',
      filePath: '/cache/empty.jpg',
      previewUri: 'file://empty',
    });
    recognize.mockResolvedValueOnce({
      rawText: '',
      barcodes: [{ format: 'ean_13', rawValue: '8437001234561' }],
    });

    const adapter = createMedicineBoxImageAdapter();
    const captured = await adapter.capture('camera');
    if (captured.outcome !== 'captured') {
      throw new Error('expected capture');
    }

    const result = await adapter.recognize(captured.value.handle);
    expect(result).toMatchObject({
      outcome: 'failed',
      error: { kind: 'VALIDATION', code: 'scan.text_missing' },
    });
  });

  it('continues OCR when quality measurement fails and releases the in-flight lock', async () => {
    captureMedicineBoxPhoto.mockResolvedValue({
      outcome: 'captured',
      filePath: '/cache/quality-fail.jpg',
      previewUri: 'file://quality-fail',
    });
    recognize.mockResolvedValueOnce({ rawText: 'LINEA 1' });
    recognize.mockResolvedValueOnce({ rawText: 'LINEA 2' });

    const adapter = createMedicineBoxImageAdapter({
      measureQuality: async () => {
        throw new Error('quality analysis failed');
      },
    });
    const captured = await adapter.capture('camera');
    if (captured.outcome !== 'captured') {
      throw new Error('expected capture');
    }

    const first = await adapter.recognize(captured.value.handle);
    expect(first.outcome).toBe('recognized');
    if (first.outcome === 'recognized') {
      expect(first.metrics.imageQualityMeasurementStatus).toBe('unavailable');
    }

    captureMedicineBoxPhoto.mockResolvedValueOnce({
      outcome: 'captured',
      filePath: '/cache/quality-fail-2.jpg',
      previewUri: 'file://quality-fail-2',
    });
    const secondCapture = await adapter.capture('camera');
    if (secondCapture.outcome !== 'captured') {
      throw new Error('expected second capture');
    }
    const second = await adapter.recognize(secondCapture.value.handle);
    expect(second.outcome).toBe('recognized');
  });

  it('awaits evaluation preparation before recognizing settles', async () => {
    captureMedicineBoxPhoto.mockResolvedValue({
      outcome: 'captured',
      filePath: '/cache/eval-order.jpg',
      previewUri: 'file://eval-order',
    });
    recognize.mockResolvedValue({ rawText: 'Producto eval' });

    let releasePrepare!: () => void;
    const prepareGate = new Promise<void>((resolve) => {
      releasePrepare = resolve;
    });
    const prepareEvaluationImageCaptureIfAllowed = vi.fn(async (_filePath: string) => {
      await prepareGate;
      return {
        evaluationImageDataUrl: 'data:image/jpeg;base64,AA==',
        evaluationImageEncodedBytes: 1,
      };
    });

    const adapter = createMedicineBoxImageAdapter({ prepareEvaluationImageCaptureIfAllowed });
    const captured = await adapter.capture('camera');
    if (captured.outcome !== 'captured') {
      throw new Error('expected capture');
    }

    let settled = false;
    const pending = adapter.recognize(captured.value.handle).then((result) => {
      settled = true;
      return result;
    });

    await vi.waitFor(() => expect(recognize).toHaveBeenCalled());
    expect(settled).toBe(false);
    expect(prepareEvaluationImageCaptureIfAllowed).toHaveBeenCalledWith('/cache/eval-order.jpg');

    releasePrepare();
    const result = await pending;
    expect(settled).toBe(true);
    expect(result).toMatchObject({
      outcome: 'recognized',
      evaluationImagePrepared: {
        evaluationImageDataUrl: 'data:image/jpeg;base64,AA==',
        evaluationImageEncodedBytes: 1,
      },
    });
  });

  it('calls native discard only from discard() after recognition, not during recognize()', async () => {
    captureMedicineBoxPhoto.mockResolvedValue({
      outcome: 'captured',
      filePath: '/cache/discard-after.jpg',
      previewUri: 'file://discard-after',
    });
    recognize.mockResolvedValue({ rawText: 'Producto X' });

    const adapter = createMedicineBoxImageAdapter();
    const captured = await adapter.capture('camera');
    if (captured.outcome !== 'captured') {
      throw new Error('expected capture');
    }

    await adapter.recognize(captured.value.handle);
    expect(discard).not.toHaveBeenCalled();

    await adapter.discard(captured.value.handle);
    expect(discard).toHaveBeenCalledWith({ path: '/cache/discard-after.jpg' });
  });

  it('maps native image too large to scan.image_too_large', async () => {
    captureMedicineBoxPhoto.mockResolvedValue({
      outcome: 'captured',
      filePath: '/cache/big.jpg',
      previewUri: 'file://big',
    });
    recognize.mockRejectedValue(new Error('Image too large'));

    const adapter = createMedicineBoxImageAdapter();
    const captured = await adapter.capture('camera');
    if (captured.outcome !== 'captured') {
      throw new Error('expected capture');
    }

    const result = await adapter.recognize(captured.value.handle);
    expect(result).toMatchObject({
      outcome: 'failed',
      error: { kind: 'VALIDATION', code: 'scan.image_too_large' },
      metrics: expect.objectContaining({ ocrLineCount: 0 }),
    });
  });
});