import { describe, expect, it } from 'vitest';
import {
  buildReleaseBuildManifestFromEnv,
  validateReleaseBuildAlignment,
} from './release-build-manifest.js';

describe('validateReleaseBuildAlignment', () => {
  const publicManifest = buildReleaseBuildManifestFromEnv({});
  const internalManifest = buildReleaseBuildManifestFromEnv({
    VITE_APP_RELEASE_CHANNEL: 'internal_evaluation',
    VITE_SCAN_EVALUATION_IMAGES: 'true',
  });

  it('allows public web bundle with public Gradle applicationId', () => {
    expect(validateReleaseBuildAlignment(publicManifest, false)).toEqual({ ok: true });
  });

  it('rejects internal web bundle without PAUTA_INTERNAL_SCAN_EVAL', () => {
    expect(validateReleaseBuildAlignment(internalManifest, false)).toEqual({
      ok: false,
      code: 'internal_bundle_requires_gradle_internal',
    });
  });

  it('rejects PAUTA_INTERNAL_SCAN_EVAL with public web bundle', () => {
    expect(validateReleaseBuildAlignment(publicManifest, true)).toEqual({
      ok: false,
      code: 'gradle_internal_forbidden_on_public_bundle',
    });
  });

  it('allows aligned internal evaluation packaging', () => {
    expect(validateReleaseBuildAlignment(internalManifest, true)).toEqual({ ok: true });
  });

  it('rejects internal channel without evaluation images flag in manifest', () => {
    const broken = buildReleaseBuildManifestFromEnv({
      VITE_APP_RELEASE_CHANNEL: 'internal_evaluation',
    });
    expect(validateReleaseBuildAlignment(broken, true)).toEqual({
      ok: false,
      code: 'internal_bundle_requires_eval_images_flag',
    });
  });
});