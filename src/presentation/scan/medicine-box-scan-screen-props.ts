import type { Result } from '../../application/result.js';
import type { CimaMedicineSummaryPage } from '../../application/cima/preview-cima-product-draft.js';
import type { CaptureMedicineBoxImageResult } from '../../application/scan/capture-medicine-box-image.js';
import type { MedicineBoxCaptureSource } from '../../application/scan/medicine-box-capture-source.js';
import type { MedicineBoxImageHandle } from '../../application/scan/medicine-box-handle-view.js';
import type { MedicineBoxLabel } from '../../application/scan/medicine-box-label-view.js';
import type { RecognizeMedicineBoxSuccess } from '../../application/scan/recognize-medicine-box.js';
import type { MedicineBoxScanObservation } from '../../application/scan/record-medicine-box-scan-telemetry.js';

export type MedicineBoxScanScreenCallbacks = Readonly<{
  recognitionAvailable: boolean;
  onOpenPrivacyInfo: () => void;
  onCaptureMedicineBoxImage: (
    source: MedicineBoxCaptureSource,
  ) => Promise<CaptureMedicineBoxImageResult>;
  onRecognizeMedicineBox: (
    handle: MedicineBoxImageHandle,
  ) => Promise<Result<RecognizeMedicineBoxSuccess>>;
  onRecordScanTelemetry: (observation: MedicineBoxScanObservation) => Promise<Result<void>>;
  onDiscardMedicineBoxImage: (handle: MedicineBoxImageHandle) => Promise<Result<void>>;
  onFindCimaMedicinesForLabel: (
    label: MedicineBoxLabel,
    page?: number,
  ) => Promise<Result<CimaMedicineSummaryPage>>;
  onTryRestoreMedicineBoxPreview: () => Promise<
    Result<{ handle: MedicineBoxImageHandle; previewUri: string }> | null
  >;
}>;