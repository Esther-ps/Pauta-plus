import { describe, expect, it } from 'vitest';
import { PROBE_NOTIFICATION_BODY, PROBE_NOTIFICATION_TITLE } from './probe-content.js';

describe('probe-content', () => {
  it('usa el título y el cuerpo fijos de la prueba', () => {
    expect(PROBE_NOTIFICATION_TITLE).toBe('pauta+');
    expect(PROBE_NOTIFICATION_BODY).toBe('Prueba técnica de notificación');
  });
});