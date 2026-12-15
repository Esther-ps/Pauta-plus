import { Capacitor } from '@capacitor/core';
import {
  MEDICINE_BOX_IMAGE_MAX_BYTES,
  MEDICINE_BOX_IMAGE_MAX_DIMENSION_PX,
} from '../../domain/scan/medicine-box-ocr-guardrails.js';
import {
  MEDICINE_BOX_IMAGE_QUALITY_SAMPLE_MAX_SIDE,
  computeMedicineBoxImageQualityFromLuminance,
  rgbaToLuminance,
  type MedicineBoxImageQualityScores,
} from '../../domain/scan/medicine-box-image-quality.js';

export type MedicineBoxImageFileMeta = Readonly<{
  imageWidthPx: number;
  imageHeightPx: number;
  imageBytes: number;
}>;

export type MedicineBoxImageQualitySnapshot = MedicineBoxImageFileMeta & MedicineBoxImageQualityScores;

export type RgbaFrame = Readonly<{
  rgba: Uint8ClampedArray;
  width: number;
  height: number;
}>;

export type MeasureMedicineBoxImageQualityDeps = Readonly<{
  loadRgbaFrame: (filePath: string) => Promise<RgbaFrame | null>;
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

function zeroScores(): MedicineBoxImageQualityScores {
  return {
    sharpnessScore: 0,
    brightnessScore: 0,
    contrastScore: 0,
    overexposureScore: 0,
  };
}

function sampleRgba(frame: RgbaFrame, targetWidth: number, targetHeight: number): Uint8ClampedArray | null {
  if (typeof document === 'undefined') {
    return null;
  }
  const sourceCanvas = document.createElement('canvas');
  sourceCanvas.width = frame.width;
  sourceCanvas.height = frame.height;
  const sourceContext = sourceCanvas.getContext('2d', { willReadFrequently: true });
  if (!sourceContext) {
    return null;
  }
  const imageData = new ImageData(new Uint8ClampedArray(frame.rgba), frame.width, frame.height);
  sourceContext.putImageData(imageData, 0, 0);

  const targetCanvas = document.createElement('canvas');
  targetCanvas.width = targetWidth;
  targetCanvas.height = targetHeight;
  const targetContext = targetCanvas.getContext('2d', { willReadFrequently: true });
  if (!targetContext) {
    return null;
  }
  targetContext.drawImage(sourceCanvas, 0, 0, targetWidth, targetHeight);
  return targetContext.getImageData(0, 0, targetWidth, targetHeight).data;
}

async function defaultLoadRgbaFrame(filePath: string): Promise<RgbaFrame | null> {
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
  const canvas = document.createElement('canvas');
  canvas.width = naturalWidth;
  canvas.height = naturalHeight;
  const context = canvas.getContext('2d', { willReadFrequently: true });
  if (!context) {
    return null;
  }
  context.drawImage(image, 0, 0);
  const data = context.getImageData(0, 0, naturalWidth, naturalHeight).data;
  return { rgba: data, width: naturalWidth, height: naturalHeight };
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

export function createMeasureMedicineBoxImageQuality(
  deps: Partial<MeasureMedicineBoxImageQualityDeps> = {},
): (filePath: string) => Promise<MedicineBoxImageQualitySnapshot | null> {
  const loadRgbaFrame = deps.loadRgbaFrame ?? defaultLoadRgbaFrame;
  const statFileBytes = deps.statFileBytes ?? defaultStatFileBytes;

  return async (filePath: string): Promise<MedicineBoxImageQualitySnapshot | null> => {
    const frame = await loadRgbaFrame(filePath);
    const bytes = (await statFileBytes(filePath)) ?? 0;
    if (!frame) {
      if (bytes <= 0) {
        return null;
      }
      return {
        imageWidthPx: 0,
        imageHeightPx: 0,
        imageBytes: bytes,
        ...zeroScores(),
      };
    }

    const { width: sampleWidth, height: sampleHeight } = scaleToMaxSide(
      frame.width,
      frame.height,
      MEDICINE_BOX_IMAGE_QUALITY_SAMPLE_MAX_SIDE,
    );

    const rgbaSample =
      sampleWidth === frame.width && sampleHeight === frame.height
        ? frame.rgba
        : sampleRgba(frame, sampleWidth, sampleHeight);

    if (!rgbaSample) {
      return {
        imageWidthPx: frame.width,
        imageHeightPx: frame.height,
        imageBytes: bytes > 0 ? bytes : 0,
        ...zeroScores(),
      };
    }

    const luminance = rgbaToLuminance(rgbaSample, sampleWidth, sampleHeight);
    const scores = computeMedicineBoxImageQualityFromLuminance(luminance, sampleWidth, sampleHeight);
    return {
      imageWidthPx: frame.width,
      imageHeightPx: frame.height,
      imageBytes: bytes > 0 ? bytes : 0,
      ...scores,
    };
  };
}

export const measureMedicineBoxImageQuality = createMeasureMedicineBoxImageQuality();