import { Capacitor } from '@capacitor/core';
import {
  scanPermissionDenied,
  scanTextMissing,
  scanUnavailable,
} from '../../domain/errors/catalog.js';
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

export function createMedicineBoxImageAdapter(): MedicineBoxImagePort {
  return {
    recognitionAvailable(): boolean {
      return Capacitor.getPlatform() === 'android';
    },

    async capture(source: MedicineBoxCaptureSource): Promise<MedicineBoxCaptureResult> {
      if (!this.recognitionAvailable()) {
        return { outcome: 'denied', error: scanUnavailable() };
      }

      const result = await captureMedicineBoxPhoto(source);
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

      const stored = resolveStoredCapture(handle);
      if (!stored) {
        return { outcome: 'failed', error: scanUnavailable() };
      }

      try {
        const result = await MedicineBoxRecognizer.recognize({ path: stored.filePath });
        if (blankText(result.rawText)) {
          return { outcome: 'failed', error: scanTextMissing() };
        }
        return { outcome: 'recognized', rawText: result.rawText };
      } catch {
        return { outcome: 'failed', error: scanUnavailable() };
      } finally {
        forgetHandle(handle);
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