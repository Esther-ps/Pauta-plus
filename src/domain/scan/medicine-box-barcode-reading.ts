export type MedicineBoxBarcodeFormat = 'ean_13' | 'data_matrix';

/** Lectura efímera del plugin; no persistir en SQLite ni enviar a red. */
export type MedicineBoxBarcodeReading = Readonly<{
  format: MedicineBoxBarcodeFormat;
  rawValue: string;
}>;