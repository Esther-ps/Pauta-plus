import type { DomainError } from '../errors/domain-error.js';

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
  | { outcome: 'recognized'; rawText: string }
  | { outcome: 'failed'; error: DomainError };

export type MedicineBoxImagePort = {
  recognitionAvailable(): boolean;
  capture(source: MedicineBoxCaptureSource): Promise<MedicineBoxCaptureResult>;
  recognize(handle: MedicineBoxImageHandle): Promise<MedicineBoxRecognizeResult>;
  discard(handle: MedicineBoxImageHandle): Promise<void>;
};