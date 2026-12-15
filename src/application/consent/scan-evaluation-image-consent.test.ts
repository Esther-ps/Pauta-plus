import { describe, expect, it } from 'vitest';
import { SCAN_EVALUATION_IMAGE_PURPOSE_KEY } from '../../domain/consent/scan-evaluation-image-purpose.js';
import type { OptionalConsentRecord } from '../../domain/consent/optional-consent-record.js';
import type { OptionalConsentRepository } from '../../domain/consent/optional-consent-repository.js';
import { findScanEvaluationImageConsent } from './find-scan-evaluation-image-consent.js';
import { grantScanEvaluationImageConsent } from './grant-scan-evaluation-image-consent.js';
import { withdrawScanEvaluationImageConsent } from './withdraw-scan-evaluation-image-consent.js';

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

describe('scan evaluation image consent', () => {
  it('se concede y retira de forma independiente', async () => {
    const consent = createOptionalConsentRepository();
    const calls: string[] = [];

    const granted = await grantScanEvaluationImageConsent({
      consent,
      clock: () => grantedAt,
      optInScanEvaluationImage: async () => {
        calls.push('opt-in');
      },
    });

    expect(granted).toMatchObject({
      ok: true,
      value: { granted: true, purposeKey: SCAN_EVALUATION_IMAGE_PURPOSE_KEY },
    });
    expect(calls).toEqual(['opt-in']);

    const withdrawn = await withdrawScanEvaluationImageConsent({
      consent,
      clock: () => withdrawnAt,
      optOutScanEvaluationImage: async () => {
        calls.push('opt-out');
      },
    });

    expect(withdrawn).toMatchObject({
      ok: true,
      value: { granted: false, purposeKey: SCAN_EVALUATION_IMAGE_PURPOSE_KEY },
    });
    expect(calls).toEqual(['opt-in', 'opt-out']);

    const visible = await findScanEvaluationImageConsent({ consent });
    expect(visible).toMatchObject({ ok: true, value: { granted: false } });
  });
});