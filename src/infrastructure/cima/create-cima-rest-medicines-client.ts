import { cimaNotFound, cimaUnavailable } from '../../domain/errors/catalog.js';
import type { CimaMedicineRef } from '../../domain/cima/cima-medicine-ref.js';
import type { CimaMedicineSearchQuery } from '../../domain/cima/cima-medicine-search.js';
import type { CimaMedicinesPort } from '../../domain/cima/cima-medicines-port.js';
import { cimaFail, cimaOk, type CimaQueryResult } from '../../domain/cima/cima-query-result.js';
import type { CimaMedicineDetail } from '../../domain/cima/cima-medicine-detail.js';
import {
  mapCimaRestMedicineDetail,
  mapCimaRestSearchResponse,
} from './map-cima-rest-response.js';
import type { CimaRestMedicineDetail, CimaRestMedicineSearchResponse } from './cima-rest-types.js';

export const CIMA_REST_BASE_URL = 'https://cima.aemps.es/cima/rest/';

export type CimaHttpResponse = {
  ok: boolean;
  status: number;
  json(): Promise<unknown>;
};

export type CimaHttpFetch = (url: string) => Promise<CimaHttpResponse>;

type ClientDeps = {
  fetchImpl?: CimaHttpFetch;
  baseUrl?: string;
};

function buildSearchParam(query: CimaMedicineSearchQuery): string {
  switch (query.mode) {
    case 'commercial_name':
      return `nombre=${encodeURIComponent(query.text)}`;
    case 'active_ingredient':
      return `practiv1=${encodeURIComponent(query.text)}`;
    case 'national_code':
      return `cn=${encodeURIComponent(query.text)}`;
  }
}

function buildSearchUrl(baseUrl: string, query: CimaMedicineSearchQuery): string {
  const params = `${buildSearchParam(query)}&pagina=${encodeURIComponent(String(query.page))}`;
  return `${baseUrl}medicamentos?${params}`;
}

function buildDetailUrl(baseUrl: string, ref: CimaMedicineRef): string {
  if (ref.kind === 'nregistro') {
    return `${baseUrl}medicamento?nregistro=${encodeURIComponent(ref.nregistro)}`;
  }
  return `${baseUrl}medicamento?cn=${encodeURIComponent(ref.cn)}`;
}

function isCimaQueryFailure(value: unknown): value is CimaQueryResult<never> {
  return (
    typeof value === 'object' &&
    value !== null &&
    'ok' in value &&
    (value as CimaQueryResult<never>).ok === false
  );
}

async function readJsonBody<T>(response: CimaHttpResponse): Promise<T | CimaQueryResult<never>> {
  try {
    return (await response.json()) as T;
  } catch {
    return cimaFail(cimaUnavailable());
  }
}

function unavailableFromStatus(status: number): boolean {
  return status === 0 || status >= 500;
}

export function createCimaRestMedicinesClient(deps: ClientDeps = {}): CimaMedicinesPort {
  const baseUrl = deps.baseUrl ?? CIMA_REST_BASE_URL;
  const fetchImpl: CimaHttpFetch = deps.fetchImpl ?? ((url) => globalThis.fetch(url));

  return {
    async findMedicines(query) {
      const url = buildSearchUrl(baseUrl, query);
      let response: CimaHttpResponse;
      try {
        response = await fetchImpl(url);
      } catch {
        return cimaFail(cimaUnavailable());
      }

      if (response.status === 404) {
        return cimaFail(cimaNotFound());
      }
      if (!response.ok) {
        return cimaFail(unavailableFromStatus(response.status) ? cimaUnavailable() : cimaNotFound());
      }

      const body = await readJsonBody<CimaRestMedicineSearchResponse>(response);
      if (isCimaQueryFailure(body)) {
        return body;
      }
      return cimaOk(mapCimaRestSearchResponse(body));
    },

    async findMedicine(ref) {
      const url = buildDetailUrl(baseUrl, ref);
      let response: CimaHttpResponse;
      try {
        response = await fetchImpl(url);
      } catch {
        return cimaFail(cimaUnavailable());
      }

      if (response.status === 404) {
        return cimaFail(cimaNotFound());
      }
      if (!response.ok) {
        return cimaFail(unavailableFromStatus(response.status) ? cimaUnavailable() : cimaNotFound());
      }

      const body = await readJsonBody<CimaRestMedicineDetail>(response);
      if (isCimaQueryFailure(body)) {
        return body;
      }
      const mapped = mapCimaRestMedicineDetail(body);
      if (!mapped) {
        return cimaFail<CimaMedicineDetail>(cimaNotFound());
      }
      return cimaOk(mapped);
    },
  };
}