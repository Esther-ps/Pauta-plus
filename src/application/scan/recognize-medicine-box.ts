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

function ocrDurationMilliseconds(startedAt: number, finishedAt: number): number {
  if (!Number.isFinite(startedAt) || !Number.isFinite(finishedAt)) {
    return 0;
  }
  const elapsed = finishedAt - startedAt;
  if (elapsed <= 0) {
    return 0;
  }
  const whole = Math.trunc(elapsed);
  if (whole > Number.MAX_SAFE_INTEGER) {
    return Number.MAX_SAFE_INTEGER;
  }
  return whole;
}

export async function recognizeMedicineBox(
  deps: RecognizeMedicineBoxDeps,
  command: RecognizeMedicineBoxCommand,
): Promise<RecognizeMedicineBoxResult> {
  return withMedicineBoxConsent(deps, async () => {
    try {
      const startedAt = deps.clock().getTime();
      const result = await deps.medicineBoxImage.recognize(command.handle);
      const ocrDurationMs = ocrDurationMilliseconds(startedAt, deps.clock().getTime());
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
      return { ok: true, value: { label, ocrDurationMs, recognitionMetrics: result.metrics } };
    } catch {
      return technicalUnexpected();
    } finally {
      try {
        await deps.medicineBoxImage.discard(command.handle);
      } catch {}
    }
  });
}