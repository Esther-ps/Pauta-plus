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

const PRODUCT_LABEL = 'product';

export function productNameMissing(): DomainError {
  return { kind: 'VALIDATION', code: `${PRODUCT_LABEL}.name_missing` };
}

export function productPresentationMissing(): DomainError {
  return { kind: 'VALIDATION', code: `${PRODUCT_LABEL}.presentation_missing` };
}

export function productTypeInvalid(): DomainError {
  return { kind: 'VALIDATION', code: `${PRODUCT_LABEL}.type_invalid` };
}

export function productNotFound(): DomainError {
  return { kind: 'NOT_FOUND', code: `${PRODUCT_LABEL}.not_found` };
}

const CONSENT_LABEL = 'consent';

export function consentRequired(): DomainError {
  return { kind: 'CONFLICT', code: `${CONSENT_LABEL}.required` };
}