export type MedicationReportDelivery = {
  downloadWeb(bytes: Uint8Array, filename: string): Promise<void>;
  saveAndroid(bytes: Uint8Array, filename: string): Promise<void>;
  shareAndroid(bytes: Uint8Array, filename: string): Promise<void>;
};