import { describe, expect, it } from 'vitest';
import { isScanEvaluationImagesBuildEnabled } from './scan-evaluation-image-env.js';

describe('isScanEvaluationImagesBuildEnabled', () => {
  it('rejects evaluation images when the release channel is production, even with the flag on', () => {
    expect(
      isScanEvaluationImagesBuildEnabled('true', {
        releaseChannel: 'production',
      }),
    ).toBe(false);
  });

  it('allows evaluation images only for internal_evaluation when the flag is on', () => {
    expect(
      isScanEvaluationImagesBuildEnabled('true', {
        releaseChannel: 'internal_evaluation',
      }),
    ).toBe(true);
  });

  it('does not treat import.meta.env.PROD as a bypass: production channel stays off regardless of prod flag', () => {
    // Regression: previously non-PROD dev builds could enable the flag on channel production.
    expect(
      isScanEvaluationImagesBuildEnabled('true', {
        releaseChannel: 'production',
      }),
    ).toBe(false);
    expect(
      isScanEvaluationImagesBuildEnabled('1', {
        releaseChannel: 'production',
      }),
    ).toBe(false);
  });

  it('enables internal_evaluation with the flag regardless of production bundle semantics', () => {
    expect(
      isScanEvaluationImagesBuildEnabled('true', {
        releaseChannel: 'internal_evaluation',
      }),
    ).toBe(true);
  });

  it('rejects when the flag is off', () => {
    expect(
      isScanEvaluationImagesBuildEnabled(undefined, {
        releaseChannel: 'internal_evaluation',
      }),
    ).toBe(false);
  });
});