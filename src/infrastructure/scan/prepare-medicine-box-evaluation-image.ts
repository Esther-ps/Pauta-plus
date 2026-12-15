import { Capacitor } from '@capacitor/core';
import {
  EVALUATION_IMAGE_DATA_URL_PREFIX,
  EVALUATION_IMAGE_JPEG_QUALITY,
  EVALUATION_IMAGE_MAX_DATA_URL_CHARS,
  EVALUATION_IMAGE_MAX_SIDE_PX,
  EVALUATION_IMAGE_PREPARE_TIMEOUT_MS,
  type PreparedMedicineBoxEvaluationImage,
} from '../../domain/scan/medicine-box-scan-evaluation-image.js';
import { logScanEvaluationDiag, scanEvaluationDiagReason } from '../../application/scan/scan-evaluation-image-diag.js';

export type { PreparedMedicineBoxEvaluationImage };

export type PrepareMedicineBoxEvaluationImageDeps = Readonly<{
  loadImage: (filePath: string) => Promise<HTMLImageElement | null>;
  createCanvas: (width: number, height: number) => HTMLCanvasElement | null;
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

async function defaultLoadImage(filePath: string): Promise<HTMLImageElement | null> {
  if (typeof Image === 'undefined') {
    logScanEvaluationDiag('prepare_encode', { reason: scanEvaluationDiagReason('prepare_no_image_element') });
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
    logScanEvaluationDiag('prepare_encode', { reason: scanEvaluationDiagReason('prepare_image_load_failed') });
    return null;
  }
  if (image.naturalWidth <= 0 || image.naturalHeight <= 0) {
    logScanEvaluationDiag('prepare_encode', { reason: scanEvaluationDiagReason('prepare_image_empty_dimensions') });
    return null;
  }
  return image;
}

function defaultCreateCanvas(width: number, height: number): HTMLCanvasElement | null {
  if (typeof document === 'undefined') {
    return null;
  }
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  return canvas;
}

export function createPrepareMedicineBoxEvaluationImage(
  deps: PrepareMedicineBoxEvaluationImageDeps = {
    loadImage: defaultLoadImage,
    createCanvas: defaultCreateCanvas,
  },
): (filePath: string) => Promise<PreparedMedicineBoxEvaluationImage | null> {
  return async function prepareMedicineBoxEvaluationImage(filePath: string) {
    const image = await deps.loadImage(filePath);
    if (!image) {
      return null;
    }

    const scaled = scaleToMaxSide(image.naturalWidth, image.naturalHeight, EVALUATION_IMAGE_MAX_SIDE_PX);
    const canvas = deps.createCanvas(scaled.width, scaled.height);
    if (!canvas) {
      logScanEvaluationDiag('prepare_encode', { reason: scanEvaluationDiagReason('prepare_no_canvas') });
      return null;
    }

    const context = canvas.getContext('2d');
    if (!context) {
      logScanEvaluationDiag('prepare_encode', { reason: scanEvaluationDiagReason('prepare_no_canvas_context') });
      return null;
    }

    context.drawImage(image, 0, 0, scaled.width, scaled.height);

    let dataUrl: string;
    try {
      dataUrl = canvas.toDataURL('image/jpeg', EVALUATION_IMAGE_JPEG_QUALITY);
    } catch {
      logScanEvaluationDiag('prepare_encode', { reason: scanEvaluationDiagReason('prepare_data_url_failed') });
      return null;
    }

    if (!dataUrl.startsWith(EVALUATION_IMAGE_DATA_URL_PREFIX) || dataUrl.length > EVALUATION_IMAGE_MAX_DATA_URL_CHARS) {
      logScanEvaluationDiag('prepare_encode', {
        reason: scanEvaluationDiagReason('prepare_data_url_invalid_or_too_large'),
      });
      return null;
    }

    const base64Length = dataUrl.length - EVALUATION_IMAGE_DATA_URL_PREFIX.length;
    return {
      evaluationImageDataUrl: dataUrl,
      evaluationImageEncodedBytes: Math.trunc((base64Length * 3) / 4),
    };
  };
}

export const prepareMedicineBoxEvaluationImage = createPrepareMedicineBoxEvaluationImage();

export async function prepareMedicineBoxEvaluationImageBounded(
  filePath: string,
  timeoutMs: number = EVALUATION_IMAGE_PREPARE_TIMEOUT_MS,
  prepare: (filePath: string) => Promise<PreparedMedicineBoxEvaluationImage | null> = prepareMedicineBoxEvaluationImage,
): Promise<PreparedMedicineBoxEvaluationImage | null> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  let timedOut = false;
  try {
    const result = await Promise.race([
      prepare(filePath),
      new Promise<null>((resolve) => {
        timer = setTimeout(() => {
          timedOut = true;
          resolve(null);
        }, timeoutMs);
      }),
    ]);
    if (timedOut && result === null) {
      logScanEvaluationDiag('prepare_bounded', { reason: scanEvaluationDiagReason('prepare_timed_out'), timeoutMs });
    }
    return result;
  } catch {
    return null;
  } finally {
    if (timer !== undefined) {
      clearTimeout(timer);
    }
  }
}