import type { CimaMedicineSummaryPage } from '../../domain/cima/cima-medicine-summary.js';
import type { DomainError } from '../../domain/errors/domain-error.js';
import { buildCimaSearchFromLabel } from '../../domain/scan/build-cima-search-from-label.js';
import type { MedicineBoxLabel } from '../../domain/scan/medicine-box-label.js';
import {
  findCimaMedicines,
  type FindCimaMedicinesDeps,
} from '../cima/find-cima-medicines.js';
import type { Result } from '../result.js';
import type { MedicineBoxScanDeps } from './medicine-box-scan-deps.js';
import { withMedicineBoxConsent } from './scan-access.js';

export type FindCimaMedicinesForLabelDeps = MedicineBoxScanDeps & FindCimaMedicinesDeps;

export type FindCimaMedicinesForLabelCommand = {
  label: MedicineBoxLabel;
  page?: number;
};

function isDomainError(value: unknown): value is DomainError {
  return typeof value === 'object' && value !== null && 'kind' in value && 'code' in value;
}

export async function findCimaMedicinesForLabel(
  deps: FindCimaMedicinesForLabelDeps,
  command: FindCimaMedicinesForLabelCommand,
): Promise<Result<CimaMedicineSummaryPage>> {
  return withMedicineBoxConsent(deps, async () => {
    const query = buildCimaSearchFromLabel(command.label, command.page);
    if (isDomainError(query)) {
      return { ok: false, kind: query.kind, code: query.code };
    }

    return findCimaMedicines(deps, {
      mode: query.mode,
      text: query.text,
      page: query.page,
    });
  });
}