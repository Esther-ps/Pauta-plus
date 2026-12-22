import { describe, expect, it } from 'vitest';
import { isScanEvaluationImagesBuildEnabled } from './scan-evaluation-image-env.js';

describe('isScanEvaluationImagesBuildEnabled', () => {
  it('rejects evaluation images in production builds even when the env flag is true', () => {
    expect(isScanEvaluationImagesBuildEnabled('true', { production: true })).toBe(false);
    expect(isScanEvaluationImagesBuildEnabled('1', { production: true })).toBe(false);
  });

  it('allows the flag only in non-production builds', () => {
    expect(isScanEvaluationImagesBuildEnabled(undefined, { production: false })).toBe(false);
    expect(isScanEvaluationImagesBuildEnabled('false', { production: false })).toBe(false);
    expect(isScanEvaluationImagesBuildEnabled('true', { production: false })).toBe(true);
    expect(isScanEvaluationImagesBuildEnabled('1', { production: false })).toBe(true);
  });
});