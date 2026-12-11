import type { CimaQueryResult } from '../../domain/cima/cima-query-result.js';
import type { Result } from '../result.js';

export function mapCimaQueryResult<T>(result: CimaQueryResult<T>): Result<T> {
  if (result.ok) {
    return { ok: true, value: result.value };
  }
  return { ok: false, kind: result.error.kind, code: result.error.code };
}