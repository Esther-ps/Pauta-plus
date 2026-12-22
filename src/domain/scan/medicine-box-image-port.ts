import type { DomainError } from '../errors/domain-error.js';
import type { MedicineBoxBarcodeNativeScanDiag } from './medicine-box-barcode-scan-diag.js';
import type { MedicineBoxBarcodeReading } from './medicine-box-barcode-reading.js';
import type { MedicineBoxRecognitionAttemptMetrics } from './medicine-box-image-quality.js';
import type { PreparedMedicineBoxEvaluationImage } from './medicine-box-scan-evaluation-image.js';

export type MedicineBoxCaptureSource = 'camera' | 'gallery';

export type MedicineBoxImageHandle = Readonly<{
  id: string;
}>;

export type MedicineBoxCaptureValue = Readonly<{
  handle: MedicineBoxImageHandle;
  previewUri: string;
}>;

export type MedicineBoxCaptureResult =
  | { outcome: 'captured'; value: MedicineBoxCaptureValue }
  | { outcome: 'cancelled' }
  | { outcome: 'denied'; error: DomainError };

export type MedicineBoxRecognizeResult =
  | {
      outcome: 'recognized';
      rawText: string;
      barcodeReadings: readonly MedicineBoxBarcodeReading[];
      barcodeNativeDiag?: MedicineBoxBarcodeNativeScanDiag | null;
      metrics: MedicineBoxRecognitionAttemptMetrics;
      evaluationImagePrepared?: PreparedMedicineBoxEvaluationImage | null;
    }
  | {
      outcome: 'failed';
      error: DomainError;
      metrics?: MedicineBoxRecognitionAttemptMetrics;
      evaluationImagePrepared?: PreparedMedicineBoxEvaluationImage | null;
    };

export type MedicineBoxImagePort = {
  recognitionAvailable(): boolean;
  capture(source: MedicineBoxCaptureSource): Promise<MedicineBoxCaptureResult>;
  recognize(handle: MedicineBoxImageHandle): Promise<MedicineBoxRecognizeResult>;
  discard(handle: MedicineBoxImageHandle): Promise<void>;
};