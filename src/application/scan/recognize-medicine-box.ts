import type { DomainError } from '../../domain/errors/domain-error.js';
import { buildMedicineBoxLabel } from '../../domain/scan/build-medicine-box-label.js';
import type { MedicineBoxRecognitionAttemptMetrics } from '../../domain/scan/medicine-box-image-quality.js';
import type { MedicineBoxImageHandle } from '../../domain/scan/medicine-box-image-port.js';
import type { MedicineBoxLabel } from '../../domain/scan/medicine-box-label.js';
import { technicalUnexpected, type ResultKind } from '../result.js';
import type { MedicineBoxScanDeps } from './medicine-box-scan-deps.js';
import { withMedicineBoxConsent } from './scan-access.js';

export type RecognizeMedicineBoxCommand = {
  handle: MedicineBoxImageHandle;
};

export type RecognizeMedicineBoxDeps = MedicineBoxScanDeps & {
  clock: () => Date;
};

export type RecognizeMedicineBoxSuccess = Readonly<{
  label: MedicineBoxLabel;
  ocrDurationMs: number;
  recognitionMetrics: MedicineBoxRecognitionAttemptMetrics;
}>;

export type RecognizeMedicineBoxResult =
  | { ok: true; value: RecognizeMedicineBoxSuccess }
  | { ok: false; kind: ResultKind; code: string; recognitionMetrics?: MedicineBoxRecognitionAttemptMetrics };

function isDomainError(value: unknown): value is DomainError {
  return typeof value === 'object' && value !== null && 'kind' in value && 'code' in value;
}

export async function recognizeMedicineBox(
  deps: RecognizeMedicineBoxDeps,
  command: RecognizeMedicineBoxCommand,
): Promise<RecognizeMedicineBoxResult> {
  return withMedicineBoxConsent(deps, async () => {
    try {
      const result = await deps.medicineBoxImage.recognize(command.handle);
      if (result.outcome === 'failed') {
        return {
          ok: false,
          kind: result.error.kind,
          code: result.error.code,
          ...(result.metrics ? { recognitionMetrics: result.metrics } : {}),
        };
      }

      const label = buildMedicineBoxLabel(result.rawText);
      if (isDomainError(label)) {
        return {
          ok: false,
          kind: label.kind,
          code: label.code,
          recognitionMetrics: result.metrics,
        };
      }
      return {
        ok: true,
        value: { label, ocrDurationMs: result.metrics.ocrDurationMs, recognitionMetrics: result.metrics },
      };
    } catch {
      return technicalUnexpected();
    } finally {
      try {
        await deps.medicineBoxImage.discard(command.handle);
      } catch {}
    }
  });
}