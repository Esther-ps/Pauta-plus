import {
  parseAppReleaseChannel,
  readAppReleaseChannelFromVite,
  type AppReleaseChannel,
} from '../release/app-release-channel.js';

function isEvaluationImagesFlagEnabled(raw: string | undefined): boolean {
  if (raw === undefined) {
    return false;
  }
  const normalized = raw.trim().toLowerCase();
  return normalized === 'true' || normalized === '1';
}

/**
 * Imágenes de evaluación solo con canal `internal_evaluation` y flag activo (independiente de `import.meta.env.PROD`).
 * Véase `build:scan-evaluation` y validación Gradle en `docs/COMMANDS.md`.
 */
export function isScanEvaluationImagesBuildEnabled(
  rawFlag: string | undefined,
  options?: {
    releaseChannel?: AppReleaseChannel;
  },
): boolean {
  if (!isEvaluationImagesFlagEnabled(rawFlag)) {
    return false;
  }
  const channel = options?.releaseChannel ?? readAppReleaseChannelFromVite();
  return channel === 'internal_evaluation';
}

export function scanEvaluationImagesEnabledFromVite(): boolean {
  const env = (import.meta as ImportMeta & { env?: Record<string, unknown> }).env;
  const flag = env?.VITE_SCAN_EVALUATION_IMAGES;
  return isScanEvaluationImagesBuildEnabled(typeof flag === 'string' ? flag : undefined);
}

export { parseAppReleaseChannel };