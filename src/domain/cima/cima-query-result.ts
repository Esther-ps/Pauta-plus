import type { DomainError } from '../errors/domain-error.js';

export type CimaQueryResult<T> =
  | { ok: true; value: T }
  | { ok: false; error: DomainError };

export function cimaOk<T>(value: T): CimaQueryResult<T> {
  return { ok: true, value };
}

export function cimaFail<T>(error: DomainError): CimaQueryResult<T> {
  return { ok: false, error };
}