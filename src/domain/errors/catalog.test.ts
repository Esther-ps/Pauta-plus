import { describe, expect, it } from 'vitest';
import {
  notificationMissing,
  notificationPermissionDenied,
  notificationUnavailable,
} from './catalog.js';
import { PROBE_NOTIFICATION_ID } from '../notifications/probe-notification.js';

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

  it('fija el identificador de la prueba en 1', () => {
    expect(PROBE_NOTIFICATION_ID).toBe(1);
  });
});