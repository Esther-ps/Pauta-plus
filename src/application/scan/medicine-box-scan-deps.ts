import type { ConsentRepository } from '../../domain/consent/consent-repository.js';
import type { MedicineBoxImagePort } from '../../domain/scan/medicine-box-image-port.js';

export type MedicineBoxScanDeps = {
  consent: ConsentRepository;
  medicineBoxImage: MedicineBoxImagePort;
};