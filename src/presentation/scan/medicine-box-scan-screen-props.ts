import type { Result } from '../../application/result.js';
import type { CimaMedicineSummaryPage } from '../../application/cima/preview-cima-product-draft.js';
import type { CaptureMedicineBoxImageResult } from '../../application/scan/capture-medicine-box-image.js';
import type { MedicineBoxCaptureSource } from '../../application/scan/medicine-box-capture-source.js';
import type { MedicineBoxImageHandle } from '../../application/scan/medicine-box-handle-view.js';
import type { MedicineBoxLabel } from '../../application/scan/medicine-box-label-view.js';
import type { RecognizeMedicineBoxResult } from '../../application/scan/recognize-medicine-box.js';
import type { EnqueueMedicineBoxScanEvaluationImageInput } from '../../application/scan/enqueue-medicine-box-scan-evaluation-image.js';
import type { MedicineBoxScanObservation } from '../../application/scan/record-medicine-box-scan-telemetry.js';
import type { MedicineBoxScanSessionProps } from './MedicineBoxScanSession.js';

export type MedicineBoxScanScreenCallbacks = Readonly<{
  recognitionAvailable: boolean;
  onOpenPrivacyInfo: () => void;
  onCaptureMedicineBoxImage: (
    source: MedicineBoxCaptureSource,
  ) => Promise<CaptureMedicineBoxImageResult>;
  onRecognizeMedicineBox: (handle: MedicineBoxImageHandle) => Promise<RecognizeMedicineBoxResult>;
  onRecordScanTelemetry: (observation: MedicineBoxScanObservation) => Promise<Result<void>>;
  onEnqueueScanEvaluationImage?: (input: EnqueueMedicineBoxScanEvaluationImageInput) => void;
  onDiscardMedicineBoxImage: (handle: MedicineBoxImageHandle) => Promise<Result<void>>;
  onFindCimaMedicinesForLabel: (
    label: MedicineBoxLabel,
    page?: number,
  ) => Promise<Result<CimaMedicineSummaryPage>>;
  onTryRestoreMedicineBoxPreview: () => Promise<
    Result<{ handle: MedicineBoxImageHandle; previewUri: string }> | null
  >;
}>;

export type MedicineBoxScanSessionScreenExtensions = Pick<
  MedicineBoxScanSessionProps,
  'onClose' | 'onManualRegister' | 'onSelectCimaNregistro'
>;

/** Maps bootstrap scan callbacks into `MedicineBoxScanSession` props (Medicación y Vademécum). */
export function buildMedicineBoxScanSessionProps(
  scan: MedicineBoxScanScreenCallbacks,
  extensions: MedicineBoxScanSessionScreenExtensions,
): MedicineBoxScanSessionProps {
  return {
    recognitionAvailable: scan.recognitionAvailable,
    onOpenPrivacyInfo: scan.onOpenPrivacyInfo,
    onCaptureMedicineBoxImage: scan.onCaptureMedicineBoxImage,
    onRecognizeMedicineBox: scan.onRecognizeMedicineBox,
    onRecordScanTelemetry: scan.onRecordScanTelemetry,
    onEnqueueScanEvaluationImage: scan.onEnqueueScanEvaluationImage,
    onDiscardMedicineBoxImage: scan.onDiscardMedicineBoxImage,
    onFindCimaMedicinesForLabel: scan.onFindCimaMedicinesForLabel,
    onTryRestorePreview: scan.onTryRestoreMedicineBoxPreview,
    ...extensions,
  };
}