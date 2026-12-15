import { registerPlugin } from '@capacitor/core';

export type MedicineBoxRecognizeNativeResult = {
  rawText: string;
};

export type MedicineBoxRecognizerPlugin = {
  recognize(options: { path: string }): Promise<MedicineBoxRecognizeNativeResult>;
  discard(options: { path: string }): Promise<void>;
  cancelActiveRecognition(): Promise<void>;
};

export const MedicineBoxRecognizer = registerPlugin<MedicineBoxRecognizerPlugin>(
  'MedicineBoxRecognizer',
);