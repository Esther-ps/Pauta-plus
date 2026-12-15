import { describe, expect, it, vi } from 'vitest';
import {
  createMeasureMedicineBoxImageQuality,
  measureMedicineBoxImageQualityBounded,
} from './measure-medicine-box-image-quality.js';

describe('measureMedicineBoxImageQuality', () => {
  it('calcula métricas a partir de un frame muestreado inyectado', async () => {
    const width = 16;
    const height = 16;
    const rgba = new Uint8ClampedArray(width * height * 4);
    for (let y = 0; y < height; y += 1) {
      for (let x = 0; x < width; x += 1) {
        const v = (x + y) % 2 === 0 ? 30 : 210;
        const i = (y * width + x) * 4;
        rgba[i] = v;
        rgba[i + 1] = v;
        rgba[i + 2] = v;
        rgba[i + 3] = 255;
      }
    }

    const measure = createMeasureMedicineBoxImageQuality({
      loadSampledFrame: async () => ({
        rgba,
        width,
        height,
        naturalWidth: 800,
        naturalHeight: 600,
      }),
      statFileBytes: async () => 4096,
    });

    const snapshot = await measure('/cache/scan.jpg');
    expect(snapshot).toEqual(
      expect.objectContaining({
        status: 'validated',
        imageWidthPx: 800,
        imageHeightPx: 600,
        imageBytes: 4096,
        scores: expect.objectContaining({
          contrastScore: expect.any(Number),
        }),
      }),
    );
    expect(snapshot.scores?.contrastScore).toBeGreaterThan(0);
  });

  it('marca unavailable si no hay frame ni tamaño de fichero', async () => {
    const measure = createMeasureMedicineBoxImageQuality({
      loadSampledFrame: async () => null,
      statFileBytes: async () => null,
    });
    const snapshot = await measure('/missing.jpg');
    expect(snapshot).toEqual({
      status: 'unavailable',
      imageWidthPx: 0,
      imageHeightPx: 0,
      imageBytes: 0,
      durationMs: expect.any(Number),
    });
  });
});

describe('measureMedicineBoxImageQualityBounded', () => {
  it('devuelve unavailable ante timeout sin lanzar', async () => {
    vi.useFakeTimers();
    const hanging = vi.fn(
      () =>
        new Promise<never>(() => {
          return undefined;
        }),
    );
    const pending = measureMedicineBoxImageQualityBounded('/cache/slow.jpg', 20, hanging);
    await vi.advanceTimersByTimeAsync(25);
    const result = await pending;
    expect(result.status).toBe('unavailable');
    expect(hanging).toHaveBeenCalled();
    vi.useRealTimers();
  });

  it('devuelve unavailable si la medición lanza error', async () => {
    const result = await measureMedicineBoxImageQualityBounded('/cache/bad.jpg', 1_000, async () => {
      throw new Error('decode failed');
    });
    expect(result.status).toBe('unavailable');
  });
});