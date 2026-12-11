import type { CimaMedicineDetail } from './cima-medicine-detail.js';
import type { CimaMedicineRef } from './cima-medicine-ref.js';
import type { CimaMedicineSearchQuery } from './cima-medicine-search.js';
import type { CimaMedicineSummaryPage } from './cima-medicine-summary.js';
import type { CimaQueryResult } from './cima-query-result.js';

export type CimaMedicinesPort = {
  findMedicines(query: CimaMedicineSearchQuery): Promise<CimaQueryResult<CimaMedicineSummaryPage>>;
  findMedicine(ref: CimaMedicineRef): Promise<CimaQueryResult<CimaMedicineDetail>>;
};