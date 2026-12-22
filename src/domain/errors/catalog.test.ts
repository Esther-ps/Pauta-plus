import { describe, expect, it } from 'vitest';
import {
  consentRequired,
  notificationMissing,
  notificationPermissionDenied,
  notificationUnavailable,
  cimaNotFound,
  cimaSearchTextMissing,
  cimaUnavailable,
  productCimaDuplicate,
  productNameMissing,
  productNotFound,
} from './catalog.js';

describe('notification error catalog', () => {
  it('expone los tres códigos de negocio de notification', () => {
    expect(notificationPermissionDenied()).toEqual({
      kind: 'VALIDATION',
      code: 'notification.permission_denied',
    });
    expect(notificationUnavailable()).toEqual({
      kind: 'UNAVAILABLE',
      code: 'notification.unavailable',
    });
    expect(notificationMissing()).toEqual({
      kind: 'NOT_FOUND',
      code: 'notification.missing',
    });
  });

  it('expone los códigos del vademécum CIMA', () => {
    expect(cimaSearchTextMissing()).toEqual({
      kind: 'VALIDATION',
      code: 'cima.search_text_missing',
    });
    expect(cimaNotFound()).toEqual({
      kind: 'NOT_FOUND',
      code: 'cima.not_found',
    });
    expect(cimaUnavailable()).toEqual({
      kind: 'UNAVAILABLE',
      code: 'cima.unavailable',
    });
    expect(productCimaDuplicate()).toEqual({
      kind: 'CONFLICT',
      code: 'product.cima_duplicate',
    });
  });

  it('expone los códigos de producto y consentimiento', () => {
    expect(productNameMissing()).toEqual({
      kind: 'VALIDATION',
      code: 'product.name_missing',
    });
    expect(productNotFound()).toEqual({
      kind: 'NOT_FOUND',
      code: 'product.not_found',
    });
    expect(consentRequired()).toEqual({
      kind: 'CONFLICT',
      code: 'consent.required',
    });
  });
});