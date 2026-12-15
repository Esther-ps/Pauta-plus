import { Capacitor } from '@capacitor/core';
import {
  scanBusy,
  scanImageTooLarge,
  scanPermissionDenied,
  scanRecognitionTimeout,
  scanTextMissing,
  scanUnavailable,
} from '../../domain/errors/catalog.js';
import type { DomainError } from '../../domain/errors/domain-error.js';
import {
  buildMedicineBoxRecognitionAttemptMetrics,
  countMedicineBoxOcrDetectedLines,
  newMedicineBoxRecognitionAttemptId,
} from '../../domain/scan/medicine-box-image-quality.js';
import {
  MEDICINE_BOX_CAPTURE_MAX_HEIGHT,
  MEDICINE_BOX_CAPTURE_MAX_WIDTH,
  MEDICINE_BOX_CAPTURE_QUALITY,
  MEDICINE_BOX_OCR_RECOGNITION_TIMEOUT_MS,
  normalizeMedicineBoxOcrText,
} from '../../domain/scan/medicine-box-ocr-guardrails.js';
import { measureMedicineBoxImageQuality } from './measure-medicine-box-image-quality.js';
import type {
  MedicineBoxCaptureResult,
  MedicineBoxCaptureSource,
  MedicineBoxImageHandle,
  MedicineBoxImagePort,
  MedicineBoxRecognizeResult,
} from '../../domain/scan/medicine-box-image-port.js';
import {
  captureMedicineBoxPhoto,
  isMedicineBoxCameraCaptureError,
  type MedicineBoxCameraCapture,
} from '../../platform/scan/capacitor-medicine-box-camera.js';
import { MedicineBoxRecognizer } from '../../platform/scan/medicine-box-recognizer-plugin.js';

type StoredCapture = Readonly<{
  filePath: string;
  previewUri: string;
}>;

const captureByHandleId = new Map<string, StoredCapture>();

function newHandleId(): string {
  return crypto.randomUUID();
}

export function adoptMedicineBoxRestoredCapture(
  capture: Pick<MedicineBoxCameraCapture, 'filePath' | 'previewUri'>,
): MedicineBoxCaptureResult {
  return registerCapture({
    outcome: 'captured',
    filePath: capture.filePath,
    previewUri: capture.previewUri,
  });
}

function registerCapture(capture: MedicineBoxCameraCapture): MedicineBoxCaptureResult {
  const handle: MedicineBoxImageHandle = { id: newHandleId() };
  captureByHandleId.set(handle.id, {
    filePath: capture.filePath,
    previewUri: capture.previewUri,
  });
  return {
    outcome: 'captured',
    value: { handle, previewUri: capture.previewUri },
  };
}

function resolveStoredCapture(handle: MedicineBoxImageHandle): StoredCapture | null {
  return captureByHandleId.get(handle.id) ?? null;
}

function forgetHandle(handle: MedicineBoxImageHandle): void {
  captureByHandleId.delete(handle.id);
}

function blankText(rawText: string): boolean {
  return rawText.trim().length === 0;
}

function mapNativeRecognitionError(error: unknown): MedicineBoxRecognizeResult {
  const message = error instanceof Error ? error.message : String(error);
  const lowered = message.toLowerCase();
  if (lowered.includes('already in progress') || lowered.includes('scan_busy')) {
    return { outcome: 'failed', error: scanBusy() };
  }
  if (lowered.includes('too large') || lowered.includes('resolution too high')) {
    return { outcome: 'failed', error: scanImageTooLarge() };
  }
  if (lowered.includes('recognition cancelled')) {
    return { outcome: 'failed', error: scanUnavailable() };
  }
  return { outcome: 'failed', error: scanUnavailable() };
}

const JS_RECOGNITION_TIMEOUT_MARKER = 'scan.recognition_timeout.js';

async function abortNativeRecognitionAfterJsTimeout(): Promise<void> {
  try {
    await MedicineBoxRecognizer.cancelActiveRecognition();
  } catch {
    // Best-effort: marca cancelación nativa; el mutex se libera cuando ML Kit termine.
  }
}

async function recognizeWithTimeout(
  nativeRecognition: Promise<{ rawText: string }>,
): Promise<{ rawText: string }> {
  let timeoutId: ReturnType<typeof setTimeout> | undefined;
  let timedOut = false;
  try {
    return await Promise.race([
      nativeRecognition,
      new Promise<never>((_, reject) => {
        timeoutId = setTimeout(() => {
          timedOut = true;
          reject(new Error(JS_RECOGNITION_TIMEOUT_MARKER));
        }, MEDICINE_BOX_OCR_RECOGNITION_TIMEOUT_MS);
      }),
    ]);
  } catch (error) {
    if (timedOut) {
      await abortNativeRecognitionAfterJsTimeout();
      throw scanRecognitionTimeout();
    }
    throw error;
  } finally {
    if (timeoutId !== undefined) {
      clearTimeout(timeoutId);
    }
  }
}

async function drainNativeRecognition(nativeRecognition: Promise<{ rawText: string }>): Promise<void> {
  try {
    await nativeRecognition;
  } catch {
    // El timeout o la cancelación ya devolvieron error al usuario; esperar evita solapar con el mutex nativo.
  }
}

export function createMedicineBoxImageAdapter(): MedicineBoxImagePort {
  let recognitionInFlight = false;

  return {
    recognitionAvailable(): boolean {
      return Capacitor.getPlatform() === 'android';
    },

    async capture(source: MedicineBoxCaptureSource): Promise<MedicineBoxCaptureResult> {
      if (!this.recognitionAvailable()) {
        return { outcome: 'denied', error: scanUnavailable() };
      }

      const result = await captureMedicineBoxPhoto(source, {
        width: MEDICINE_BOX_CAPTURE_MAX_WIDTH,
        height: MEDICINE_BOX_CAPTURE_MAX_HEIGHT,
        quality: MEDICINE_BOX_CAPTURE_QUALITY,
      });
      if (isMedicineBoxCameraCaptureError(result)) {
        switch (result.outcome) {
          case 'cancelled':
            return { outcome: 'cancelled' };
          case 'permission_denied':
            return { outcome: 'denied', error: scanPermissionDenied() };
          case 'unavailable':
            return { outcome: 'denied', error: scanUnavailable() };
        }
      }
      return registerCapture(result);
    },

    async recognize(handle: MedicineBoxImageHandle): Promise<MedicineBoxRecognizeResult> {
      if (!this.recognitionAvailable()) {
        return { outcome: 'failed', error: scanUnavailable() };
      }

      if (recognitionInFlight) {
        return { outcome: 'failed', error: scanBusy() };
      }

      const stored = resolveStoredCapture(handle);
      if (!stored) {
        return { outcome: 'failed', error: scanUnavailable() };
      }

      recognitionInFlight = true;
      const attemptId = newMedicineBoxRecognitionAttemptId();
      const qualitySnapshot = await measureMedicineBoxImageQuality(stored.filePath);
      const nativeRecognition = MedicineBoxRecognizer.recognize({ path: stored.filePath });
      try {
        const result = await recognizeWithTimeout(nativeRecognition);
        const detectedLines = countMedicineBoxOcrDetectedLines(result.rawText);
        const metrics = buildMedicineBoxRecognitionAttemptMetrics(attemptId, qualitySnapshot, detectedLines);
        const rawText = normalizeMedicineBoxOcrText(result.rawText);
        if (blankText(rawText)) {
          return { outcome: 'failed', error: scanTextMissing(), metrics };
        }
        return { outcome: 'recognized', rawText, metrics };
      } catch (error) {
        const detectedLines = 0;
        const metrics = buildMedicineBoxRecognitionAttemptMetrics(attemptId, qualitySnapshot, detectedLines);
        if (typeof error === 'object' && error !== null && 'kind' in error && 'code' in error) {
          return { outcome: 'failed', error: error as DomainError, metrics };
        }
        const mapped = mapNativeRecognitionError(error);
        if (mapped.outcome === 'failed') {
          return { ...mapped, metrics };
        }
        return mapped;
      } finally {
        forgetHandle(handle);
        void drainNativeRecognition(nativeRecognition).finally(() => {
          recognitionInFlight = false;
        });
      }
    },

    async discard(handle: MedicineBoxImageHandle): Promise<void> {
      const stored = resolveStoredCapture(handle);
      if (!stored) {
        return;
      }

      forgetHandle(handle);
      if (!this.recognitionAvailable()) {
        return;
      }

      try {
        await MedicineBoxRecognizer.discard({ path: stored.filePath });
      } catch {
        // File may already have been removed after recognition.
      }
    },
  };
}