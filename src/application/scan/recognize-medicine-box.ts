import type { DomainError } from '../../domain/errors/domain-error.js';
import { buildMedicineBoxLabel } from '../../domain/scan/build-medicine-box-label.js';
import { emptyMedicineBoxLabel } from '../../domain/scan/medicine-box-label.js';
import { mergeMedicineBoxLabelFromSources } from '../../domain/scan/merge-medicine-box-label-from-sources.js';
import { parseMedicineBoxBarcodes } from '../../domain/scan/parse-medicine-box-barcodes.js';
import type { MedicineBoxRecognitionAttemptMetrics } from '../../domain/scan/medicine-box-image-quality.js';
import type { MedicineBoxImageHandle } from '../../domain/scan/medicine-box-image-port.js';
import type { MedicineBoxLabel } from '../../domain/scan/medicine-box-label.js';
import type { PreparedMedicineBoxEvaluationImage } from '../../domain/scan/medicine-box-scan-evaluation-image.js';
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
  nationalCodeConflict: boolean;
  nationalCodeResolutionRequired: boolean;
  ocrNationalCode: string | null;
  barcodeNationalCode: string | null;
  barcodeNationalCodeCandidates: readonly string[];
  ocrDurationMs: number;
  recognitionMetrics: MedicineBoxRecognitionAttemptMetrics;
  evaluationImagePrepared?: PreparedMedicineBoxEvaluationImage | null;
}>;

export type RecognizeMedicineBoxResult =
  | { ok: true; value: RecognizeMedicineBoxSuccess }
  | {
      ok: false;
      kind: ResultKind;
      code: string;
      recognitionMetrics?: MedicineBoxRecognitionAttemptMetrics;
      evaluationImagePrepared?: PreparedMedicineBoxEvaluationImage | null;
    };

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
          evaluationImagePrepared: result.evaluationImagePrepared ?? null,
        };
      }

      const barcodeParse = parseMedicineBoxBarcodes(result.barcodeReadings);
      let ocrLabel = buildMedicineBoxLabel(result.rawText);
      if (isDomainError(ocrLabel)) {
        const barcodeCanSustainRecognition =
          barcodeParse.nationalCodeCandidates.length > 0 || barcodeParse.ambiguousNationalCodes;
        if (ocrLabel.code === 'scan.text_missing' && barcodeCanSustainRecognition) {
          ocrLabel = emptyMedicineBoxLabel();
        } else {
          return {
            ok: false,
            kind: ocrLabel.kind,
            code: ocrLabel.code,
            recognitionMetrics: result.metrics,
            evaluationImagePrepared: result.evaluationImagePrepared ?? null,
          };
        }
      }
      const merged = mergeMedicineBoxLabelFromSources(ocrLabel, barcodeParse);
      return {
        ok: true,
        value: {
          label: merged.label,
          nationalCodeConflict: merged.nationalCodeConflict,
          nationalCodeResolutionRequired: merged.nationalCodeResolutionRequired,
          ocrNationalCode: merged.ocrNationalCode,
          barcodeNationalCode: merged.barcodeNationalCode,
          barcodeNationalCodeCandidates: merged.barcodeNationalCodeCandidates,
          ocrDurationMs: result.metrics.ocrDurationMs,
          recognitionMetrics: result.metrics,
          evaluationImagePrepared: result.evaluationImagePrepared ?? null,
        },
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