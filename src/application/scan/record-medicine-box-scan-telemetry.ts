import type { MedicineBoxScanTelemetryPort } from '../../domain/scan/medicine-box-scan-telemetry-port.js';
import {
  validateMedicineBoxScanObservation,
  type MedicineBoxScanObservation,
} from '../../domain/scan/medicine-box-scan-telemetry.js';
import { technicalUnexpected, type Result } from '../result.js';

export type { MedicineBoxScanObservation };

export type RecordMedicineBoxScanTelemetryDeps = {
  telemetry: MedicineBoxScanTelemetryPort;
};

export async function recordMedicineBoxScanTelemetry(
  deps: RecordMedicineBoxScanTelemetryDeps,
  observation: unknown,
): Promise<Result<void>> {
  const validated = validateMedicineBoxScanObservation(observation);
  if ('kind' in validated) {
    return { ok: false, kind: validated.kind, code: validated.code };
  }

  try {
    const recorded = await deps.telemetry.record(validated);
    if (!recorded.ok) {
      return { ok: false, kind: recorded.kind, code: recorded.code };
    }
    return { ok: true, value: undefined };
  } catch {
    return technicalUnexpected();
  }
}
