/// <reference types="vitest/config" />
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { defineConfig, loadEnv, type Plugin } from 'vite';

function releaseBuildManifestPlugin(): Plugin {
  let mode = 'production';
  return {
    name: 'pauta-release-build-manifest',
    apply: 'build',
    configResolved(config) {
      mode = config.mode;
    },
    closeBundle() {
      const env = loadEnv(mode, process.cwd(), '');
      const manifest = {
        schemaVersion: 1,
        releaseChannel: parseReleaseChannel(env.VITE_APP_RELEASE_CHANNEL),
        scanEvaluationImagesRequested: isTruthyEnvFlag(env.VITE_SCAN_EVALUATION_IMAGES),
      };
      const out = resolve('dist', 'release-build-manifest.json');
      writeFileSync(out, `${JSON.stringify(manifest, null, 2)}\n`);
      console.log(`Wrote ${out} (releaseChannel=${manifest.releaseChannel})`);
    },
  };
}

function parseReleaseChannel(raw: string | undefined): 'production' | 'internal_evaluation' {
  if (raw === undefined || raw.trim() === '') {
    return 'production';
  }
  const normalized = raw.trim().toLowerCase().replace(/-/g, '_');
  return normalized === 'internal_evaluation' ? 'internal_evaluation' : 'production';
}

function isTruthyEnvFlag(raw: string | undefined): boolean {
  if (raw === undefined) {
    return false;
  }
  const normalized = raw.trim().toLowerCase();
  return normalized === 'true' || normalized === '1';
}

export default defineConfig({
  plugins: [react(), tailwindcss(), releaseBuildManifestPlugin()],
  optimizeDeps: {
    exclude: ['jeep-sqlite', '@capacitor-community/sqlite'],
  },
  test: {
    environment: 'node',
    include: ['src/**/*.{test,spec}.{ts,tsx}'],
    exclude: ['**/node_modules/**', '**/apm_modules/**', '**/dist/**'],
  },
});