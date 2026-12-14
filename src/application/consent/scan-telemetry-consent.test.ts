import { describe, expect, it } from 'vitest';
import { SCAN_TELEMETRY_PURPOSE_KEY } from '../../domain/consent/scan-telemetry-purpose.js';
import type { OptionalConsentRecord } from '../../domain/consent/optional-consent-record.js';
import type { OptionalConsentRepository } from '../../domain/consent/optional-consent-repository.js';
import { createFakeConsentRepository, grantedConsent } from '../products/test-fakes.js';
import { PRIVACY_PURPOSE_VERSION } from './privacy-purpose.js';
import { findScanTelemetryConsent } from './find-scan-telemetry-consent.js';
import { grantScanTelemetryConsent } from './grant-scan-telemetry-consent.js';
import { withdrawScanTelemetryConsent } from './withdraw-scan-telemetry-consent.js';

const grantedAt = new Date('2026-06-01T12:00:00.000Z');
const withdrawnAt = new Date('2026-06-02T12:00:00.000Z');

function createOptionalConsentRepository(): OptionalConsentRepository & { current: OptionalConsentRecord | null } {
  return {
    current: null,
    async save(record) {
      this.current = record;
    },
    async findByPurpose(purposeKey) {
      if (this.current?.purposeKey !== purposeKey) {
        return null;
      }
      return this.current;
    },
  };
}

describe('scan telemetry consent', () => {
  it('está desactivado cuando no hay constancia', async () => {
    const result = await findScanTelemetryConsent({ consent: createOptionalConsentRepository() });

    expect(result).toEqual({
      ok: true,
      value: {
        granted: false,
        grantedAt: null,
        purposeKey: null,
        withdrawnAt: null,
      },
    });
  });

  it('se concede y se retira sin cambiar el consentimiento de privacidad local', async () => {
    const privacy = createFakeConsentRepository(grantedConsent(PRIVACY_PURPOSE_VERSION));
    const privacyBefore = await privacy.findCurrent();
    const consent = createOptionalConsentRepository();
    const calls: string[] = [];

    const granted = await grantScanTelemetryConsent({
      consent,
      clock: () => grantedAt,
      optInScanTelemetry: async () => {
        calls.push('opt-in');
      },
    });

    expect(granted).toEqual({
      ok: true,
      value: {
        granted: true,
        grantedAt: grantedAt.toISOString(),
        purposeKey: SCAN_TELEMETRY_PURPOSE_KEY,
        withdrawnAt: null,
      },
    });
    expect(calls).toEqual(['opt-in']);

    const visible = await findScanTelemetryConsent({ consent });
    expect(visible).toMatchObject({ ok: true, value: { granted: true, purposeKey: SCAN_TELEMETRY_PURPOSE_KEY } });

    const withdrawn = await withdrawScanTelemetryConsent({
      consent,
      clock: () => withdrawnAt,
      optOutScanTelemetry: async () => {
        calls.push('opt-out');
      },
    });

    expect(withdrawn).toEqual({
      ok: true,
      value: {
        granted: false,
        grantedAt: grantedAt.toISOString(),
        purposeKey: SCAN_TELEMETRY_PURPOSE_KEY,
        withdrawnAt: withdrawnAt.toISOString(),
      },
    });
    expect(calls).toEqual(['opt-in', 'opt-out']);
    expect(await privacy.findCurrent()).toEqual(privacyBefore);
  });
});
