import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const envFile = readFileSync('.env.ios-scan-diag', 'utf8');

function envValue(key: string): string | undefined {
  const match = new RegExp(`^${key}=(.*)$`, 'm').exec(envFile);
  return match?.[1]?.trim();
}

describe('.env.ios-scan-diag', () => {
  it('enciende el diagnóstico local y deja apagadas las fotografías de evaluación', () => {
    expect(envValue('VITE_SCAN_EVALUATION_DIAG')).toBe('true');
    expect(envValue('VITE_SCAN_EVALUATION_IMAGES')).toBe('false');
    expect(envValue('VITE_APP_RELEASE_CHANNEL')).toBe('internal_evaluation');
  });
});
