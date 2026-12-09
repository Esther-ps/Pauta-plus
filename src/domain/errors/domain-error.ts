export type DomainErrorKind = 'VALIDATION' | 'NOT_FOUND' | 'CONFLICT' | 'UNAVAILABLE';

export type DomainError = {
  kind: DomainErrorKind;
  code: string;
};