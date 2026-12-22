import { describe, expect, it } from 'vitest';
import { isScanEvaluationImagesBuildEnabled } from './scan-evaluation-image-env.js';

describe('isScanEvaluationImagesBuildEnabled', () => {
  it('rejects evaluation images on public production bundles even when the flag is true', () => {
    expect(
      isScanEvaluationImagesBuildEnabled('true', {
        production: true,
        releaseChannel: 'production',
      }),
    ).toBe(false);
  });

  it('allows evaluation images on internal_evaluation production bundles when the flag is set', () => {
    expect(
      isScanEvaluationImagesBuildEnabled('true', {
        production: true,
        releaseChannel: 'internal_evaluation',
      }),
    ).toBe(true);
  });

  it('allows the flag in local dev (non-production) with default production channel', () => {
    expect(
      isScanEvaluationImagesBuildEnabled('true', {
        production: false,
        releaseChannel: 'production',
      }),
    ).toBe(true);
  });

  it('rejects when the flag is off', () => {
    expect(
      isScanEvaluationImagesBuildEnabled(undefined, {
        production: false,
        releaseChannel: 'internal_evaluation',
      }),
    ).toBe(false);
  });
});