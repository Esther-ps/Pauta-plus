import type { MedicineBoxScanEvaluationImagePort } from '../../domain/scan/medicine-box-scan-evaluation-image-port.js';
import {
  buildMedicineBoxScanEvaluationImagePayload,
  type MedicineBoxScanEvaluationImageAttempt,
} from '../../domain/scan/medicine-box-scan-evaluation-image.js';
import { technicalUnexpected, type Result } from '../result.js';

export type RecordMedicineBoxScanEvaluationImageDeps = {
  evaluationImage: MedicineBoxScanEvaluationImagePort;
  scanEvaluationImagesEnabled: boolean;
  isScanTelemetryConsentGranted: () => Promise<boolean>;
  isScanEvaluationImageConsentGranted: () => Promise<boolean>;
};

export async function recordMedicineBoxScanEvaluationImage(
  deps: RecordMedicineBoxScanEvaluationImageDeps,
  attempt: MedicineBoxScanEvaluationImageAttempt,
): Promise<Result<void>> {
  if (!deps.scanEvaluationImagesEnabled) {
    return { ok: true, value: undefined };
  }

  let telemetryGranted = false;
  let imageGranted = false;
  try {
    telemetryGranted = await deps.isScanTelemetryConsentGranted();
    imageGranted = await deps.isScanEvaluationImageConsentGranted();
  } catch {
    return technicalUnexpected();
  }

  if (!telemetryGranted || !imageGranted) {
    return { ok: true, value: undefined };
  }

  const payload = buildMedicineBoxScanEvaluationImagePayload(attempt);
  if ('kind' in payload) {
    return { ok: false, kind: payload.kind, code: payload.code };
  }

  try {
    return await deps.evaluationImage.record(payload);
  } catch {
    return technicalUnexpected();
  }
}