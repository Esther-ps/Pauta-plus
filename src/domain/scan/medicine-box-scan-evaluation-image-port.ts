import type { DomainErrorKind } from '../errors/domain-error.js';
import type { MedicineBoxScanEvaluationImagePayload } from './medicine-box-scan-evaluation-image.js';

export type MedicineBoxScanEvaluationImageResult =
  | { ok: true; value: undefined }
  | { ok: false; kind: DomainErrorKind | 'TECHNICAL'; code: string };

export type MedicineBoxScanEvaluationImagePort = {
  record(payload: MedicineBoxScanEvaluationImagePayload): Promise<MedicineBoxScanEvaluationImageResult>;
};