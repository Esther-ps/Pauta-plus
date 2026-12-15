import type { MedicineBoxCaptureSource } from '../../domain/scan/medicine-box-image-port.js';
import type { MedicineBoxRecognitionAttemptMetrics } from '../../domain/scan/medicine-box-image-quality.js';
import type { MedicineBoxScanAttemptErrorCode } from '../../domain/scan/medicine-box-scan-telemetry.js';
import type {
  MedicineBoxScanEvaluationOutcome,
  PreparedMedicineBoxEvaluationImage,
} from '../../domain/scan/medicine-box-scan-evaluation-image.js';
import {
  recordMedicineBoxScanEvaluationImage,
  type RecordMedicineBoxScanEvaluationImageDeps,
} from './record-medicine-box-scan-evaluation-image.js';

export type EnqueueMedicineBoxScanEvaluationImageInput = Readonly<{
  metrics: MedicineBoxRecognitionAttemptMetrics;
  outcome: MedicineBoxScanEvaluationOutcome;
  errorCode?: MedicineBoxScanAttemptErrorCode;
  captureSource?: MedicineBoxCaptureSource;
  evaluationImagePrepared: PreparedMedicineBoxEvaluationImage;
}>;

export function enqueueMedicineBoxScanEvaluationImage(
  deps: RecordMedicineBoxScanEvaluationImageDeps,
  input: EnqueueMedicineBoxScanEvaluationImageInput,
): void {
  void recordMedicineBoxScanEvaluationImage(deps, {
    metrics: input.metrics,
    outcome: input.outcome,
    errorCode: input.errorCode,
    captureSource: input.captureSource,
    evaluationImageDataUrl: input.evaluationImagePrepared.evaluationImageDataUrl,
    evaluationImageEncodedBytes: input.evaluationImagePrepared.evaluationImageEncodedBytes,
  }).catch(() => undefined);
}