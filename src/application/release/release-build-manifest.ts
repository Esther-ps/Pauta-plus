import type { AppReleaseChannel } from './app-release-channel.js';
import { parseAppReleaseChannel } from './app-release-channel.js';

export const RELEASE_BUILD_MANIFEST_SCHEMA_VERSION = 1 as const;

export type ReleaseBuildManifest = {
  schemaVersion: typeof RELEASE_BUILD_MANIFEST_SCHEMA_VERSION;
  releaseChannel: AppReleaseChannel;
  scanEvaluationImagesRequested: boolean;
};

export type ReleaseAlignmentErrorCode =
  | 'internal_bundle_requires_gradle_internal'
  | 'gradle_internal_forbidden_on_public_bundle'
  | 'internal_bundle_requires_eval_images_flag';

export type ReleaseAlignmentResult =
  | { ok: true }
  | { ok: false; code: ReleaseAlignmentErrorCode };

export function isScanEvaluationImagesEnvFlag(raw: string | undefined): boolean {
  if (raw === undefined) {
    return false;
  }
  const normalized = raw.trim().toLowerCase();
  return normalized === 'true' || normalized === '1';
}

export function buildReleaseBuildManifestFromEnv(env: {
  VITE_APP_RELEASE_CHANNEL?: string;
  VITE_SCAN_EVALUATION_IMAGES?: string;
}): ReleaseBuildManifest {
  return {
    schemaVersion: RELEASE_BUILD_MANIFEST_SCHEMA_VERSION,
    releaseChannel: parseAppReleaseChannel(env.VITE_APP_RELEASE_CHANNEL),
    scanEvaluationImagesRequested: isScanEvaluationImagesEnvFlag(env.VITE_SCAN_EVALUATION_IMAGES),
  };
}

/** Gradle `PAUTA_INTERNAL_SCAN_EVAL=true` ↔ manifiesto Vite en assets. */
export function validateReleaseBuildAlignment(
  manifest: ReleaseBuildManifest,
  gradleInternalScanEval: boolean,
): ReleaseAlignmentResult {
  if (manifest.releaseChannel === 'internal_evaluation' && !gradleInternalScanEval) {
    return { ok: false, code: 'internal_bundle_requires_gradle_internal' };
  }
  if (manifest.releaseChannel === 'production' && gradleInternalScanEval) {
    return { ok: false, code: 'gradle_internal_forbidden_on_public_bundle' };
  }
  if (manifest.releaseChannel === 'internal_evaluation' && !manifest.scanEvaluationImagesRequested) {
    return { ok: false, code: 'internal_bundle_requires_eval_images_flag' };
  }
  return { ok: true };
}

export function assertReleaseBuildAlignment(
  manifest: ReleaseBuildManifest,
  gradleInternalScanEval: boolean,
): void {
  const result = validateReleaseBuildAlignment(manifest, gradleInternalScanEval);
  if (!result.ok) {
    throw new Error(result.code);
  }
}