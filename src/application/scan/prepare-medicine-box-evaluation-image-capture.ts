import type { PreparedMedicineBoxEvaluationImage } from '../../domain/scan/medicine-box-scan-evaluation-image.js';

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
  if (!deps.scanEvaluationImagesEnabled || !deps.isPostHogConfigured()) {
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
    return null;
  }

  if (!telemetryGranted || !imageGranted) {
    return null;
  }

  try {
    return await deps.prepareBounded(filePath);
  } catch {
    return null;
  }
}