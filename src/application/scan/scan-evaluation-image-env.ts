export function isScanEvaluationImagesBuildEnabled(raw: string | undefined): boolean {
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