export type AppReleaseChannel = 'production' | 'internal_evaluation';

export function parseAppReleaseChannel(raw: string | undefined): AppReleaseChannel {
  if (raw === undefined || raw.trim() === '') {
    return 'production';
  }
  const normalized = raw.trim().toLowerCase().replace(/-/g, '_');
  if (normalized === 'internal_evaluation') {
    return 'internal_evaluation';
  }
  return 'production';
}

export function readAppReleaseChannelFromVite(): AppReleaseChannel {
  const env = (import.meta as ImportMeta & { env?: Record<string, unknown> }).env;
  const raw = env?.VITE_APP_RELEASE_CHANNEL;
  return parseAppReleaseChannel(typeof raw === 'string' ? raw : undefined);
}