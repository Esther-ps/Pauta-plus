import { Capacitor } from '@capacitor/core';
import {
  MEDICINE_BOX_IMAGE_MAX_BYTES,
  MEDICINE_BOX_IMAGE_MAX_DIMENSION_PX,
  MEDICINE_BOX_IMAGE_QUALITY_MEASUREMENT_TIMEOUT_MS,
} from '../../domain/scan/medicine-box-ocr-guardrails.js';
import {
  MEDICINE_BOX_IMAGE_QUALITY_SAMPLE_MAX_SIDE,
  computeMedicineBoxImageQualityFromLuminance,
  rgbaToLuminance,
  unavailableMedicineBoxImageQualityMeasure,
  type MedicineBoxImageQualityMeasureResult,
  type MedicineBoxImageQualityScores,
} from '../../domain/scan/medicine-box-image-quality.js';

export type SampledRgbaFrame = Readonly<{
  rgba: Uint8ClampedArray;
  width: number;
  height: number;
  naturalWidth: number;
  naturalHeight: number;
}>;

export type MeasureMedicineBoxImageQualityDeps = Readonly<{
  loadSampledFrame: (filePath: string) => Promise<SampledRgbaFrame | null>;
  statFileBytes: (filePath: string) => Promise<number | null>;
}>;

function scaleToMaxSide(width: number, height: number, maxSide: number): { width: number; height: number } {
  const longest = Math.max(width, height);
  if (longest <= maxSide) {
    return { width, height };
  }
  const scale = maxSide / longest;
  return {
    width: Math.max(1, Math.round(width * scale)),
    height: Math.max(1, Math.round(height * scale)),
  };
}

async function defaultStatFileBytes(filePath: string): Promise<number | null> {
  try {
    const url = Capacitor.convertFileSrc(filePath);
    const response = await fetch(url);
    if (!response.ok) {
      return null;
    }
    const blob = await response.blob();
    const size = blob.size;
    if (!Number.isFinite(size) || size < 0 || size > MEDICINE_BOX_IMAGE_MAX_BYTES) {
      return null;
    }
    return Math.trunc(size);
  } catch {
    return null;
  }
}

/**
 * Decodifica y muestrea en un solo canvas (máx. 512 px por lado), sin buffer a resolución completa.
 */
async function defaultLoadSampledFrame(filePath: string): Promise<SampledRgbaFrame | null> {
  if (typeof document === 'undefined' || typeof Image === 'undefined') {
    return null;
  }
  const url = Capacitor.convertFileSrc(filePath);
  const image = new Image();
  image.decoding = 'async';
  image.crossOrigin = 'anonymous';
  const loaded = new Promise<void>((resolve, reject) => {
    image.onload = () => resolve();
    image.onerror = () => reject(new Error('image load failed'));
  });
  image.src = url;
  try {
    await loaded;
  } catch {
    return null;
  }
  const naturalWidth = image.naturalWidth;
  const naturalHeight = image.naturalHeight;
  if (
    naturalWidth <= 0 ||
    naturalHeight <= 0 ||
    naturalWidth > MEDICINE_BOX_IMAGE_MAX_DIMENSION_PX ||
    naturalHeight > MEDICINE_BOX_IMAGE_MAX_DIMENSION_PX
  ) {
    return null;
  }
  const { width, height } = scaleToMaxSide(
    naturalWidth,
    naturalHeight,
    MEDICINE_BOX_IMAGE_QUALITY_SAMPLE_MAX_SIDE,
  );
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d', { willReadFrequently: true });
  if (!context) {
    return null;
  }
  context.drawImage(image, 0, 0, width, height);
  const data = context.getImageData(0, 0, width, height).data;
  return {
    rgba: data,
    width,
    height,
    naturalWidth,
    naturalHeight,
  };
}

export function createMeasureMedicineBoxImageQuality(
  deps: Partial<MeasureMedicineBoxImageQualityDeps> = {},
): (filePath: string) => Promise<MedicineBoxImageQualityMeasureResult> {
  const loadSampledFrame = deps.loadSampledFrame ?? defaultLoadSampledFrame;
  const statFileBytes = deps.statFileBytes ?? defaultStatFileBytes;

  return async (filePath: string): Promise<MedicineBoxImageQualityMeasureResult> => {
    const started = performance.now();
    const bytes = (await statFileBytes(filePath)) ?? 0;
    let frame: SampledRgbaFrame | null = null;
    try {
      frame = await loadSampledFrame(filePath);
    } catch {
      frame = null;
    }
    const durationMs = Math.max(0, Math.trunc(performance.now() - started));

    if (!frame) {
      if (bytes <= 0) {
        return unavailableMedicineBoxImageQualityMeasure(durationMs);
      }
      return unavailableMedicineBoxImageQualityMeasure(durationMs, {
        imageBytes: bytes,
      });
    }

    const luminance = rgbaToLuminance(frame.rgba, frame.width, frame.height);
    const scores = computeMedicineBoxImageQualityFromLuminance(luminance, frame.width, frame.height);
    return {
      status: 'validated',
      imageWidthPx: frame.naturalWidth,
      imageHeightPx: frame.naturalHeight,
      imageBytes: bytes > 0 ? bytes : 0,
      durationMs,
      scores: scores satisfies MedicineBoxImageQualityScores,
    };
  };
}

export const measureMedicineBoxImageQuality = createMeasureMedicineBoxImageQuality();

export async function measureMedicineBoxImageQualityBounded(
  filePath: string,
  timeoutMs: number = MEDICINE_BOX_IMAGE_QUALITY_MEASUREMENT_TIMEOUT_MS,
  measure: (filePath: string) => Promise<MedicineBoxImageQualityMeasureResult> = measureMedicineBoxImageQuality,
): Promise<MedicineBoxImageQualityMeasureResult> {
  const started = performance.now();
  let timedOut = false;
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    const result = await Promise.race([
      measure(filePath),
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => {
          timedOut = true;
          reject(new Error('image quality measurement timeout'));
        }, timeoutMs);
      }),
    ]);
    return result;
  } catch {
    const durationMs = Math.max(0, Math.trunc(performance.now() - started));
    return unavailableMedicineBoxImageQualityMeasure(durationMs);
  } finally {
    if (timer !== undefined) {
      clearTimeout(timer);
    }
    if (timedOut) {
      // La promesa de measure puede seguir en vuelo; OCR no la espera.
    }
  }
}