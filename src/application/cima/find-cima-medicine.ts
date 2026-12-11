import type { CimaMedicineDetail } from '../../domain/cima/cima-medicine-detail.js';
import type { CimaMedicineRef } from '../../domain/cima/cima-medicine-ref.js';
import type { CimaMedicinesPort } from '../../domain/cima/cima-medicines-port.js';
import type { Result } from '../result.js';
import { mapCimaQueryResult } from './map-cima-query-result.js';

export type FindCimaMedicineDeps = {
  cima: CimaMedicinesPort;
};

export type FindCimaMedicineCommand = CimaMedicineRef;

export async function findCimaMedicine(
  deps: FindCimaMedicineDeps,
  command: FindCimaMedicineCommand,
): Promise<Result<CimaMedicineDetail>> {
  const result = await deps.cima.findMedicine(command);
  return mapCimaQueryResult(result);
}