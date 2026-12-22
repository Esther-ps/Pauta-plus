import { describe, expect, it } from 'vitest';
import { parseAppReleaseChannel } from './app-release-channel.js';

describe('parseAppReleaseChannel', () => {
  it('defaults to production', () => {
    expect(parseAppReleaseChannel(undefined)).toBe('production');
    expect(parseAppReleaseChannel('')).toBe('production');
    expect(parseAppReleaseChannel('production')).toBe('production');
  });

  it('accepts internal evaluation spellings', () => {
    expect(parseAppReleaseChannel('internal_evaluation')).toBe('internal_evaluation');
    expect(parseAppReleaseChannel('internal-evaluation')).toBe('internal_evaluation');
  });
});