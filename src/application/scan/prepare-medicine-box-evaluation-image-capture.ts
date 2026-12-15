import type { PreparedMedicineBoxEvaluationImage } from '../../domain/scan/medicine-box-scan-evaluation-image.js';
import { logScanEvaluationDiag, scanEvaluationDiagReason } from './scan-evaluation-image-diag.js';

export type PrepareMedicineBoxEvaluationImageCaptureDeps = Readonly<{
  scanEvaluationImagesEnabled: boolean;
  isPostHogConfigured: () => boolean;
  isScanTelemetryConsentGranted: () => Promise<boolean>;
  isScanEvaluationImageConsentGranted: () => Promise<boolean>;
  prepareBounded: (filePath: string) => Promise<PreparedMedicineBoxEvaluationImage | null>;
}>;

export async function prepareMedicineBoxEvaluationImageCaptureIfAllowed(
  deps: PrepareMedicineBoxEvaluationImageCaptureDeps,
  filePath: string,
): Promise<PreparedMedicineBoxEvaluationImage | null> {
  if (!deps.scanEvaluationImagesEnabled) {
    logScanEvaluationDiag('prepare_gate', { reason: scanEvaluationDiagReason('build_flag_off') });
    return null;
  }
  if (!deps.isPostHogConfigured()) {
    logScanEvaluationDiag('prepare_gate', { reason: scanEvaluationDiagReason('posthog_not_configured') });
    return null;
  }

  let telemetryGranted = false;
  let imageGranted = false;
  try {
    [telemetryGranted, imageGranted] = await Promise.all([
      deps.isScanTelemetryConsentGranted(),
      deps.isScanEvaluationImageConsentGranted(),
    ]);
  } catch {
    logScanEvaluationDiag('prepare_gate', { reason: scanEvaluationDiagReason('consent_check_failed') });
    return null;
  }

  if (!telemetryGranted) {
    logScanEvaluationDiag('prepare_gate', { reason: scanEvaluationDiagReason('telemetry_consent_missing') });
    return null;
  }
  if (!imageGranted) {
    logScanEvaluationDiag('prepare_gate', { reason: scanEvaluationDiagReason('evaluation_consent_missing') });
    return null;
  }

  logScanEvaluationDiag('prepare_bounded_start', { hasFilePath: filePath.length > 0 });
  try {
    const prepared = await deps.prepareBounded(filePath);
    logScanEvaluationDiag('prepare_bounded_end', { prepared: prepared !== null });
    return prepared;
  } catch {
    logScanEvaluationDiag('prepare_bounded_end', { reason: scanEvaluationDiagReason('prepare_bounded_threw') });
    return null;
  }
}