import type { MedicineBoxScanEvaluationImagePort } from '../../domain/scan/medicine-box-scan-evaluation-image-port.js';
import {
  buildMedicineBoxScanEvaluationImagePayload,
  type MedicineBoxScanEvaluationImageAttempt,
} from '../../domain/scan/medicine-box-scan-evaluation-image.js';
import { technicalUnexpected, type Result } from '../result.js';
import { logScanEvaluationDiag, scanEvaluationDiagReason } from './scan-evaluation-image-diag.js';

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
    logScanEvaluationDiag('record', { reason: scanEvaluationDiagReason('build_flag_off') });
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
    logScanEvaluationDiag('record', {
      reason: scanEvaluationDiagReason('record_consents_block'),
      telemetryGranted,
      imageGranted,
      attemptId: attempt.metrics.attemptId,
    });
    return { ok: true, value: undefined };
  }

  const payload = buildMedicineBoxScanEvaluationImagePayload(attempt);
  if ('kind' in payload) {
    logScanEvaluationDiag('record', {
      reason: scanEvaluationDiagReason('record_build_payload_failed'),
      code: payload.code,
      attemptId: attempt.metrics.attemptId,
    });
    return { ok: false, kind: payload.kind, code: payload.code };
  }

  logScanEvaluationDiag('record', {
    reason: scanEvaluationDiagReason('record_enqueued'),
    attemptId: payload.attemptId,
    outcome: payload.outcome,
  });
  try {
    const result = await deps.evaluationImage.record(payload);
    if (!result.ok) {
      logScanEvaluationDiag('record', {
        reason: scanEvaluationDiagReason('record_controller_reject'),
        code: result.code,
        attemptId: payload.attemptId,
      });
    }
    return result;
  } catch {
    return technicalUnexpected();
  }
}