import { registerPlugin } from '@capacitor/core';

export type MedicineBoxRecognizeNativeBarcode = {
  format: 'ean_13' | 'data_matrix';
  rawValue: string;
};

export type MedicineBoxRecognizeNativeResult = {
  rawText: string;
  barcodes?: MedicineBoxRecognizeNativeBarcode[];
};

export type MedicineBoxRecognizerPlugin = {
  recognize(options: { path: string }): Promise<MedicineBoxRecognizeNativeResult>;
  discard(options: { path: string }): Promise<void>;
  cancelActiveRecognition(): Promise<void>;
};

export const MedicineBoxRecognizer = registerPlugin<MedicineBoxRecognizerPlugin>(
  'MedicineBoxRecognizer',
);