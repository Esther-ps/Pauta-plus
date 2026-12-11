import type { MedicineBoxImageHandle } from '../../domain/scan/medicine-box-image-port.js';
import { technicalUnexpected, type Result } from '../result.js';
import type { MedicineBoxScanDeps } from './medicine-box-scan-deps.js';

export type DiscardMedicineBoxImageCommand = {
  handle: MedicineBoxImageHandle;
};

export async function discardMedicineBoxImage(
  deps: MedicineBoxScanDeps,
  command: DiscardMedicineBoxImageCommand,
): Promise<Result<void>> {
  try {
    await deps.medicineBoxImage.discard(command.handle);
    return { ok: true, value: undefined };
  } catch {
    return technicalUnexpected();
  }
}