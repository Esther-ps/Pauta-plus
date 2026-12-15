import type { MedicineBoxRecognitionAttemptMetrics } from '../../domain/scan/medicine-box-image-quality.js';
import type { MedicineBoxCaptureSource } from '../../domain/scan/medicine-box-image-port.js';
import type { MedicineBoxScanAttemptErrorCode } from '../../domain/scan/medicine-box-scan-telemetry.js';
import type { MedicineBoxScanEvaluationOutcome } from '../../domain/scan/medicine-box-scan-evaluation-image.js';
import type { PreparedMedicineBoxEvaluationImage } from '../../domain/scan/medicine-box-scan-evaluation-image.js';
import { technicalUnexpected, type Result } from '../result.js';
import {
  recordMedicineBoxScanEvaluationImage,
  type RecordMedicineBoxScanEvaluationImageDeps,
} from './record-medicine-box-scan-evaluation-image.js';

export type SubmitMedicineBoxEvaluationImageFromCaptureDeps = RecordMedicineBoxScanEvaluationImageDeps & {
  prepareEvaluationImage: (filePath: string) => Promise<PreparedMedicineBoxEvaluationImage | null>;
};

export type SubmitMedicineBoxEvaluationImageFromCaptureInput = Readonly<{
  filePath: string;
  metrics: MedicineBoxRecognitionAttemptMetrics;
  outcome: MedicineBoxScanEvaluationOutcome;
  errorCode?: MedicineBoxScanAttemptErrorCode;
  captureSource?: MedicineBoxCaptureSource;
}>;

export async function submitMedicineBoxEvaluationImageFromCapture(
  deps: SubmitMedicineBoxEvaluationImageFromCaptureDeps,
  input: SubmitMedicineBoxEvaluationImageFromCaptureInput,
): Promise<Result<void>> {
  let prepared: PreparedMedicineBoxEvaluationImage | null;
  try {
    prepared = await deps.prepareEvaluationImage(input.filePath);
  } catch {
    return technicalUnexpected();
  }
  if (prepared === null) {
    return { ok: true, value: undefined };
  }

  return recordMedicineBoxScanEvaluationImage(deps, {
    metrics: input.metrics,
    outcome: input.outcome,
    errorCode: input.errorCode,
    captureSource: input.captureSource,
    evaluationImageDataUrl: prepared.evaluationImageDataUrl,
    evaluationImageEncodedBytes: prepared.evaluationImageEncodedBytes,
  });
}