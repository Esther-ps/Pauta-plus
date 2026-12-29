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
  unavailableMedicineBoxImageQualityMeasure,
  type MedicineBoxImageQualityMeasureResult,
} from '../../domain/scan/medicine-box-image-quality.js';
import { parseMedicineBoxBarcodes } from '../../domain/scan/parse-medicine-box-barcodes.js';
import {
  MEDICINE_BOX_CAPTURE_MAX_HEIGHT,
  MEDICINE_BOX_CAPTURE_MAX_WIDTH,
  MEDICINE_BOX_CAPTURE_QUALITY,
  MEDICINE_BOX_IMAGE_QUALITY_MEASUREMENT_TIMEOUT_MS,
  MEDICINE_BOX_OCR_RECOGNITION_TIMEOUT_MS,
  normalizeMedicineBoxOcrText,
} from '../../domain/scan/medicine-box-ocr-guardrails.js';
import { measureMedicineBoxImageQualityBounded } from './measure-medicine-box-image-quality.js';
import type {
  MedicineBoxCaptureResult,
  MedicineBoxCaptureSource,
  MedicineBoxImageHandle,
  MedicineBoxImagePort,
  MedicineBoxRecognizeResult,
} from '../../domain/scan/medicine-box-image-port.js';
import { logScanEvaluationDiag, scanEvaluationDiagReason } from '../../application/scan/scan-evaluation-image-diag.js';
import type { PreparedMedicineBoxEvaluationImage } from '../../domain/scan/medicine-box-scan-evaluation-image.js';
import {
  captureMedicineBoxPhoto,
  isMedicineBoxCameraCaptureError,
  type MedicineBoxCameraCapture,
} from '../../platform/scan/capacitor-medicine-box-camera.js';
import type { MedicineBoxBarcodeNativeScanDiag } from '../../domain/scan/medicine-box-barcode-scan-diag.js';
import type { MedicineBoxBarcodeReading } from '../../domain/scan/medicine-box-barcode-reading.js';
import {
  MedicineBoxRecognizer,
  type MedicineBoxRecognizeNativeBarcode,
  type MedicineBoxRecognizeNativeBarcodeDiag,
  type MedicineBoxRecognizeNativeResult,
} from '../../platform/scan/medicine-box-recognizer-plugin.js';

type StoredCapture = Readonly<{
  filePath: string;
  previewUri: string;
  captureSource: MedicineBoxCaptureSource;
}>;

const captureByHandleId = new Map<string, StoredCapture>();

export type CreateMedicineBoxImageAdapterDeps = Readonly<{
  measureQuality?: (filePath: string) => Promise<MedicineBoxImageQualityMeasureResult>;
  qualityMeasurementTimeoutMs?: number;
  now?: () => number;
  prepareEvaluationImageCaptureIfAllowed?: (
    filePath: string,
  ) => Promise<PreparedMedicineBoxEvaluationImage | null>;
}>;

function newHandleId(): string {
  return crypto.randomUUID();
}

export function adoptMedicineBoxRestoredCapture(
  capture: Pick<MedicineBoxCameraCapture, 'filePath' | 'previewUri'>,
  captureSource: MedicineBoxCaptureSource = 'camera',
): MedicineBoxCaptureResult {
  return registerCapture(
    {
      outcome: 'captured',
      filePath: capture.filePath,
      previewUri: capture.previewUri,
    },
    captureSource,
  );
}

function registerCapture(
  capture: MedicineBoxCameraCapture,
  captureSource: MedicineBoxCaptureSource,
): MedicineBoxCaptureResult {
  const handle: MedicineBoxImageHandle = { id: newHandleId() };
  captureByHandleId.set(handle.id, {
    filePath: capture.filePath,
    previewUri: capture.previewUri,
    captureSource,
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

function mapNativeBarcodeDiag(
  diag?: MedicineBoxRecognizeNativeBarcodeDiag,
): MedicineBoxBarcodeNativeScanDiag | null {
  if (!diag) {
    return null;
  }
  return {
    fullFrameDataMatrix: Boolean(diag.fullFrameDataMatrix),
    regionCropAttempted: Boolean(diag.regionCropAttempted),
    regionCropDataMatrix: Boolean(diag.regionCropDataMatrix),
    ean13Count: diag.ean13Count ?? 0,
    dataMatrixCount: diag.dataMatrixCount ?? 0,
  };
}

function mapNativeBarcodeReadings(
  barcodes?: readonly MedicineBoxRecognizeNativeBarcode[],
): MedicineBoxBarcodeReading[] {
  if (!barcodes?.length) {
    return [];
  }
  return barcodes
    .filter(
      (reading): reading is MedicineBoxBarcodeReading =>
        reading.format === 'ean_13' || reading.format === 'data_matrix',
    )
    .map((reading) => ({
      format: reading.format,
      rawValue: reading.rawValue,
    }));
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
  nativeRecognition: Promise<MedicineBoxRecognizeNativeResult>,
): Promise<MedicineBoxRecognizeNativeResult> {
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

async function drainNativeRecognition(
  nativeRecognition: Promise<MedicineBoxRecognizeNativeResult>,
): Promise<void> {
  try {
    await nativeRecognition;
  } catch {
    // El timeout o la cancelación ya devolvieron error al usuario; esperar evita solapar con el mutex nativo.
  }
}

function elapsedMs(startedAt: number, finishedAt: number): number {
  if (!Number.isFinite(startedAt) || !Number.isFinite(finishedAt)) {
    return 0;
  }
  const elapsed = finishedAt - startedAt;
  if (elapsed <= 0) {
    return 0;
  }
  const whole = Math.trunc(elapsed);
  return whole > Number.MAX_SAFE_INTEGER ? Number.MAX_SAFE_INTEGER : whole;
}

async function measureQualitySafe(
  filePath: string,
  measureQuality: (filePath: string) => Promise<MedicineBoxImageQualityMeasureResult>,
  timeoutMs: number,
): Promise<MedicineBoxImageQualityMeasureResult> {
  try {
    return await measureMedicineBoxImageQualityBounded(filePath, timeoutMs, measureQuality);
  } catch {
    return unavailableMedicineBoxImageQualityMeasure(0);
  }
}

export function createMedicineBoxImageAdapter(
  deps: CreateMedicineBoxImageAdapterDeps = {},
): MedicineBoxImagePort {
  let recognitionInFlight = false;
  const now = deps.now ?? (() => performance.now());
  const qualityTimeoutMs =
    deps.qualityMeasurementTimeoutMs ?? MEDICINE_BOX_IMAGE_QUALITY_MEASUREMENT_TIMEOUT_MS;
  const measureQuality =
    deps.measureQuality ??
    ((filePath: string) => measureMedicineBoxImageQualityBounded(filePath, qualityTimeoutMs));

  return {
    recognitionAvailable(): boolean {
      const platform = Capacitor.getPlatform();
      return platform === 'android' || platform === 'ios';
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
      return registerCapture(result, source);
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
      let nativeRecognition: Promise<MedicineBoxRecognizeNativeResult> | undefined;
      let recognizeResult: MedicineBoxRecognizeResult = { outcome: 'failed', error: scanUnavailable() };

      try {
        const qualityMeasure = await measureQualitySafe(stored.filePath, measureQuality, qualityTimeoutMs);

        nativeRecognition = MedicineBoxRecognizer.recognize({ path: stored.filePath });
        const ocrStartedAt = now();
        try {
          const result = await recognizeWithTimeout(nativeRecognition);
          const ocrDurationMs = elapsedMs(ocrStartedAt, now());
          const detectedLines = countMedicineBoxOcrDetectedLines(result.rawText);
          const metrics = buildMedicineBoxRecognitionAttemptMetrics({
            attemptId,
            measure: qualityMeasure,
            ocrLineCount: detectedLines,
            ocrDurationMs,
          });
          const rawText = normalizeMedicineBoxOcrText(result.rawText);
          const barcodeReadings = mapNativeBarcodeReadings(result.barcodes);
          const barcodeParse = parseMedicineBoxBarcodes(barcodeReadings);
          const barcodeSustainsEmptyOcr =
            barcodeParse.nationalCodeCandidates.length > 0 || barcodeParse.ambiguousNationalCodes;
          if (blankText(rawText) && !barcodeSustainsEmptyOcr) {
            recognizeResult = { outcome: 'failed', error: scanTextMissing(), metrics };
          } else {
            recognizeResult = {
              outcome: 'recognized',
              rawText,
              barcodeReadings,
              barcodeNativeDiag: mapNativeBarcodeDiag(result.barcodeDiag),
              metrics,
            };
          }
        } catch (error) {
          const ocrDurationMs = elapsedMs(ocrStartedAt, now());
          const metrics = buildMedicineBoxRecognitionAttemptMetrics({
            attemptId,
            measure: qualityMeasure,
            ocrLineCount: 0,
            ocrDurationMs,
          });
          if (typeof error === 'object' && error !== null && 'kind' in error && 'code' in error) {
            const domainError = error as DomainError;
            recognizeResult = { outcome: 'failed', error: domainError, metrics };
          } else {
            const mapped = mapNativeRecognitionError(error);
            recognizeResult =
              mapped.outcome === 'failed' ? { ...mapped, metrics } : { ...mapped, metrics };
          }
        }
      } finally {
        const recognitionMetrics =
          'metrics' in recognizeResult ? recognizeResult.metrics : undefined;
        if (recognitionMetrics && deps.prepareEvaluationImageCaptureIfAllowed) {
          logScanEvaluationDiag('adapter_prepare', {
            phase: scanEvaluationDiagReason('adapter_prepare_start'),
            attemptId: recognitionMetrics.attemptId,
          });
          try {
            const evaluationImagePrepared = await deps.prepareEvaluationImageCaptureIfAllowed(stored.filePath);
            recognizeResult = { ...recognizeResult, evaluationImagePrepared };
            logScanEvaluationDiag('adapter_prepare', {
              phase: scanEvaluationDiagReason('adapter_prepare_done'),
              attemptId: recognitionMetrics.attemptId,
              prepared: evaluationImagePrepared !== null,
            });
          } catch {
            recognizeResult = { ...recognizeResult, evaluationImagePrepared: null };
            logScanEvaluationDiag('adapter_prepare', {
              phase: scanEvaluationDiagReason('adapter_prepare_threw'),
              attemptId: recognitionMetrics.attemptId,
            });
          }
        } else if (recognitionMetrics && !deps.prepareEvaluationImageCaptureIfAllowed) {
          logScanEvaluationDiag('adapter_prepare', {
            reason: scanEvaluationDiagReason('adapter_prepare_skipped_no_hook'),
            attemptId: recognitionMetrics.attemptId,
          });
        }
        if (nativeRecognition) {
          void drainNativeRecognition(nativeRecognition).finally(() => {
            recognitionInFlight = false;
          });
        } else {
          recognitionInFlight = false;
        }
      }
      return recognizeResult;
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
