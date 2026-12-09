import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

describe('scaffold environment', () => {
  it('ignora node_modules, dist y local.properties en git', () => {
    const gitignore = readFileSync('.gitignore', 'utf8');
    expect(gitignore).toMatch(/node_modules/);
    expect(gitignore).toMatch(/\bdist\//);
    expect(gitignore).toMatch(/local\.properties/);
  });

  it('expone los scripts dev, build, test y check:boundaries', () => {
    const manifest = JSON.parse(readFileSync('package.json', 'utf8')) as {
      scripts: Record<string, string>;
      packageManager?: string;
    };
    expect(manifest.scripts.dev).toBeTruthy();
    expect(manifest.scripts.build).toBeTruthy();
    expect(manifest.scripts.test).toBeTruthy();
    expect(manifest.scripts['check:boundaries']).toBeTruthy();
    expect(manifest.packageManager).toMatch(/^pnpm@/);
  });

  it('restringe presentación e impide imports de platform en dependency-cruiser', () => {
    const configSource = readFileSync('.dependency-cruiser.cjs', 'utf8');
    expect(configSource).toMatch(/presentation-layers/);
    expect(configSource).toMatch(/platform/);
    expect(configSource).toMatch(/domain-isolated/);
  });
});