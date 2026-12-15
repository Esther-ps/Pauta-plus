import { describe, expect, it } from 'vitest';
import { createMeasureMedicineBoxImageQuality } from './measure-medicine-box-image-quality.js';

describe('measureMedicineBoxImageQuality', () => {
  it('calcula métricas a partir de un frame inyectado', async () => {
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
      loadRgbaFrame: async () => ({ rgba, width, height }),
      statFileBytes: async () => 4096,
    });

    const snapshot = await measure('/cache/scan.jpg');
    expect(snapshot).toEqual(
      expect.objectContaining({
        imageWidthPx: width,
        imageHeightPx: height,
        imageBytes: 4096,
        sharpnessScore: expect.any(Number),
        brightnessScore: expect.any(Number),
        contrastScore: expect.any(Number),
        overexposureScore: expect.any(Number),
      }),
    );
    expect(snapshot?.contrastScore).toBeGreaterThan(0);
  });

  it('devuelve null si no hay frame ni tamaño de fichero', async () => {
    const measure = createMeasureMedicineBoxImageQuality({
      loadRgbaFrame: async () => null,
      statFileBytes: async () => null,
    });
    expect(await measure('/missing.jpg')).toBeNull();
  });
});