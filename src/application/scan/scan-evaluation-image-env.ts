function isViteProductionBuild(): boolean {
  const env = (import.meta as ImportMeta & { env?: { PROD?: boolean } }).env;
  return env?.PROD === true;
}

/** Build flag for evaluation JPEGs; never enabled in production bundles (Vite `import.meta.env.PROD`). */
export function isScanEvaluationImagesBuildEnabled(
  raw: string | undefined,
  options?: { production?: boolean },
): boolean {
  const production = options?.production ?? isViteProductionBuild();
  if (production) {
    return false;
  }
  if (raw === undefined) {
    return false;
  }
  const normalized = raw.trim().toLowerCase();
  return normalized === 'true' || normalized === '1';
}

export function scanEvaluationImagesEnabledFromVite(): boolean {
  const env = (import.meta as ImportMeta & { env?: Record<string, unknown> }).env;
  const flag = env?.VITE_SCAN_EVALUATION_IMAGES;
  return isScanEvaluationImagesBuildEnabled(typeof flag === 'string' ? flag : undefined);
}