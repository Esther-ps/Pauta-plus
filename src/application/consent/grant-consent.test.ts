import { describe, expect, it } from 'vitest';
import { createFakeConsentRepository } from '../products/test-fakes.js';
import { grantConsent } from './grant-consent.js';
import { withdrawConsent } from './withdraw-consent.js';
import { PRIVACY_PURPOSE_VERSION } from './privacy-purpose.js';

describe('consent use cases', () => {
  const fixedNow = new Date('2026-06-01T12:00:00.000Z');

  it('grantConsent guarda constancia local', async () => {
    const consent = createFakeConsentRepository(null);

    const result = await grantConsent(
      { consent, clock: () => fixedNow },
      { purposeVersion: PRIVACY_PURPOSE_VERSION },
    );

    expect(result).toEqual({
      ok: true,
      value: {
        granted: true,
        grantedAt: fixedNow.toISOString(),
        purposeVersion: PRIVACY_PURPOSE_VERSION,
        withdrawnAt: null,
      },
    });
  });

  it('withdrawConsent registra retirada', async () => {
    const consent = createFakeConsentRepository({
      grantedAt: '2026-01-01T00:00:00.000Z',
      purposeVersion: 'privacy-v1',
      withdrawnAt: null,
    });

    const result = await withdrawConsent({
      consent,
      clock: () => fixedNow,
    });

    expect(result).toMatchObject({
      ok: true,
      value: {
        granted: false,
        withdrawnAt: fixedNow.toISOString(),
      },
    });
  });
});
