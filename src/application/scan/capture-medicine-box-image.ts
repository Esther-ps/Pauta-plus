import type {
  MedicineBoxCaptureSource,
  MedicineBoxCaptureValue,
} from '../../domain/scan/medicine-box-image-port.js';
import { consentRequired } from '../../domain/errors/catalog.js';
import { hasCurrentPrivacyConsent } from '../consent/privacy-purpose.js';
import { technicalUnexpected, type Result } from '../result.js';
import type { MedicineBoxScanDeps } from './medicine-box-scan-deps.js';

export type CaptureMedicineBoxImageCommand = {
  source: MedicineBoxCaptureSource;
};

export type CaptureMedicineBoxImageResult =
  | Result<MedicineBoxCaptureValue>
  | { cancelled: true };

export async function captureMedicineBoxImage(
  deps: MedicineBoxScanDeps,
  command: CaptureMedicineBoxImageCommand,
): Promise<CaptureMedicineBoxImageResult> {
  try {
    const consent = await deps.consent.findCurrent();
    if (!hasCurrentPrivacyConsent(consent)) {
      return { ok: false, ...consentRequired() };
    }
  } catch {
    return technicalUnexpected();
  }

  try {
    const result = await deps.medicineBoxImage.capture(command.source);
    switch (result.outcome) {
      case 'captured':
        return { ok: true, value: result.value };
      case 'cancelled':
        return { cancelled: true };
      case 'denied':
        return { ok: false, kind: result.error.kind, code: result.error.code };
    }
  } catch {
    return technicalUnexpected();
  }
}