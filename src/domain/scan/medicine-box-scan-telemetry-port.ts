import type { DomainErrorKind } from '../errors/domain-error.js';
import type { MedicineBoxScanObservation } from './medicine-box-scan-telemetry.js';

export type MedicineBoxScanTelemetryResult =
  | { ok: true; value: undefined }
  | { ok: false; kind: DomainErrorKind | 'TECHNICAL'; code: string };

export type MedicineBoxScanTelemetryPort = {
  record(observation: MedicineBoxScanObservation): Promise<MedicineBoxScanTelemetryResult>;
};
