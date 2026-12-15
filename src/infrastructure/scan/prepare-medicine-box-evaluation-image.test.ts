import { describe, expect, it, vi } from 'vitest';
import { EVALUATION_IMAGE_DATA_URL_PREFIX } from '../../domain/scan/medicine-box-scan-evaluation-image.js';
import {
  createPrepareMedicineBoxEvaluationImage,
  prepareMedicineBoxEvaluationImageBounded,
} from './prepare-medicine-box-evaluation-image.js';

describe('prepareMedicineBoxEvaluationImage', () => {
  it('re-encoda a JPEG data URL sin EXIF', async () => {
    const prepare = createPrepareMedicineBoxEvaluationImage({
      loadImage: async () =>
        ({
          naturalWidth: 1200,
          naturalHeight: 800,
        }) as HTMLImageElement,
      createCanvas: (width, height) => {
        const canvas = {
          width,
          height,
          getContext: () =>
            ({
              drawImage: () => undefined,
            }) as unknown as CanvasRenderingContext2D,
          toDataURL: () => `${EVALUATION_IMAGE_DATA_URL_PREFIX}ZmFrZWpwZWc=`,
        };
        return canvas as unknown as HTMLCanvasElement;
      },
    });

    const prepared = await prepare('/cache/eval.jpg');
    expect(prepared?.evaluationImageDataUrl).toBe(`${EVALUATION_IMAGE_DATA_URL_PREFIX}ZmFrZWpwZWc=`);
    expect(prepared?.evaluationImageEncodedBytes).toBeGreaterThan(0);
  });

  it('returns null when preparation exceeds the bounded timeout', async () => {
    vi.useFakeTimers();
    const slowPrepare = vi.fn(
      () =>
        new Promise<null>((resolve) => {
          setTimeout(() => resolve(null), 10_000);
        }),
    );

    const pending = prepareMedicineBoxEvaluationImageBounded('/cache/slow.jpg', 50, slowPrepare);
    await vi.advanceTimersByTimeAsync(60);
    await expect(pending).resolves.toBeNull();
    vi.useRealTimers();
  });
});