import {
  buildCimaMedicineSearchQuery,
  type CimaSearchMode,
} from '../../domain/cima/cima-medicine-search.js';
import type { CimaMedicineSummaryPage } from '../../domain/cima/cima-medicine-summary.js';
import type { CimaMedicinesPort } from '../../domain/cima/cima-medicines-port.js';
import type { DomainError } from '../../domain/errors/domain-error.js';
import type { Result } from '../result.js';
import { mapCimaQueryResult } from './map-cima-query-result.js';

export type FindCimaMedicinesDeps = {
  cima: CimaMedicinesPort;
};

export type FindCimaMedicinesCommand = {
  mode: CimaSearchMode;
  text: string;
  page?: number;
};

function isDomainError(value: unknown): value is DomainError {
  return typeof value === 'object' && value !== null && 'kind' in value;
}

export async function findCimaMedicines(
  deps: FindCimaMedicinesDeps,
  command: FindCimaMedicinesCommand,
): Promise<Result<CimaMedicineSummaryPage>> {
  const query = buildCimaMedicineSearchQuery(command.mode, command.text, command.page);
  if (isDomainError(query)) {
    return { ok: false, kind: query.kind, code: query.code };
  }

  const result = await deps.cima.findMedicines(query);
  return mapCimaQueryResult(result);
}