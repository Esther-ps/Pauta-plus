/// <reference types="vite/client" />

const LOG_PREFIX = '[Pauta+ Telemetry]';

export function scanTelemetryDevLog(message: string, detail?: Record<string, unknown>): void {
  if (!import.meta.env.DEV) {
    return;
  }
  if (detail === undefined) {
    console.info(LOG_PREFIX, message);
    return;
  }
  console.info(LOG_PREFIX, message, detail);
}

export function scanTelemetryDevError(message: string, detail?: Record<string, unknown>): void {
  if (!import.meta.env.DEV) {
    return;
  }
  if (detail === undefined) {
    console.warn(LOG_PREFIX, message);
    return;
  }
  console.warn(LOG_PREFIX, message, detail);
}

/** Chrome major from UA for WebView compatibility notes; no full UA string. */
export function webViewChromeMajorFromNavigator(): number | null {
  if (typeof navigator === 'undefined') {
    return null;
  }
  const match = /Chrome\/(\d+)/.exec(navigator.userAgent);
  if (!match) {
    return null;
  }
  const major = Number.parseInt(match[1], 10);
  return Number.isFinite(major) ? major : null;
}

export function scanTelemetryEnvDiagnostics(env: {
  VITE_POSTHOG_KEY?: string;
  VITE_POSTHOG_HOST?: string;
}): Record<string, unknown> {
  const rawHost = env.VITE_POSTHOG_HOST?.trim() ?? '';
  const rawKey = env.VITE_POSTHOG_KEY?.trim() ?? '';
  return {
    keyPresent: rawKey.length > 0,
    hostPresent: rawHost.length > 0,
    hostScheme: rawHost.startsWith('https://') ? 'https' : rawHost === '' ? 'missing' : 'other',
    webViewChromeMajor: webViewChromeMajorFromNavigator(),
    viteMode: import.meta.env.MODE,
  };
}