import type { DomainErrorKind } from '../domain/errors/domain-error.js';

export type ResultKind = DomainErrorKind | 'TECHNICAL';

export type Result<T> =
  | { ok: true; value: T }
  | { ok: false; kind: ResultKind; code: string };

export const technicalUnexpected = (): Extract<Result<never>, { ok: false }> => ({
  ok: false,
  kind: 'TECHNICAL',
  code: 'technical.unexpected',
});