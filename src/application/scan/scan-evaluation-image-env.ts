import {
  parseAppReleaseChannel,
  readAppReleaseChannelFromVite,
  type AppReleaseChannel,
} from '../release/app-release-channel.js';

function isViteProductionBuild(): boolean {
  const env = (import.meta as ImportMeta & { env?: { PROD?: boolean } }).env;
  return env?.PROD === true;
}

function isEvaluationImagesFlagEnabled(raw: string | undefined): boolean {
  if (raw === undefined) {
    return false;
  }
  const normalized = raw.trim().toLowerCase();
  return normalized === 'true' || normalized === '1';
}

/**
 * Build flag for evaluation JPEGs. Disabled for public production (`VITE_APP_RELEASE_CHANNEL` unset o `production`).
 * Internal Android evaluation builds use `--mode scan-evaluation` (véase `.env.scan-evaluation` y `docs/COMMANDS.md`).
 */
export function isScanEvaluationImagesBuildEnabled(
  rawFlag: string | undefined,
  options?: {
    production?: boolean;
    releaseChannel?: AppReleaseChannel;
  },
): boolean {
  if (!isEvaluationImagesFlagEnabled(rawFlag)) {
    return false;
  }
  const channel = options?.releaseChannel ?? readAppReleaseChannelFromVite();
  const production = options?.production ?? isViteProductionBuild();
  if (channel === 'internal_evaluation') {
    return true;
  }
  if (channel === 'production' && production) {
    return false;
  }
  return true;
}

export function scanEvaluationImagesEnabledFromVite(): boolean {
  const env = (import.meta as ImportMeta & { env?: Record<string, unknown> }).env;
  const flag = env?.VITE_SCAN_EVALUATION_IMAGES;
  return isScanEvaluationImagesBuildEnabled(typeof flag === 'string' ? flag : undefined);
}

export { parseAppReleaseChannel };