import type { DomainError } from './domain-error.js';

const NOTIFICATION_LABEL = 'notification';

export function notificationPermissionDenied(): DomainError {
  return { kind: 'VALIDATION', code: `${NOTIFICATION_LABEL}.permission_denied` };
}

export function notificationUnavailable(): DomainError {
  return { kind: 'UNAVAILABLE', code: `${NOTIFICATION_LABEL}.unavailable` };
}

export function notificationMissing(): DomainError {
  return { kind: 'NOT_FOUND', code: `${NOTIFICATION_LABEL}.missing` };
}