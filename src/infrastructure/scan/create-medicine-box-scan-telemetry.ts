/// <reference types="vite/client" />

import type { BeforeSendFn, CaptureResult, PostHogConfig } from 'posthog-js';
import type { MedicineBoxScanTelemetryPort } from '../../domain/scan/medicine-box-scan-telemetry-port.js';
import {
  scanTelemetryDevError,
  scanTelemetryDevLog,
  webViewChromeMajorFromNavigator,
} from '../../application/scan/scan-telemetry-dev-log.js';
import {
  MEDICINE_BOX_SCAN_TELEMETRY_EVENTS,
  validateMedicineBoxScanObservation,
  type MedicineBoxScanObservation,
} from '../../domain/scan/medicine-box-scan-telemetry.js';

const ALLOWED_PROPERTY_KEYS = [
  'recognitionAvailable',
  'attemptIndex',
  'errorCode',
  'ocrDurationMs',
  'flowDurationMs',
  'recognizedFieldCount',
  'expectedFieldCount',
  'fieldFillRate',
  'captureSource',
  'attemptCount',
  'succeededAttemptCount',
] as const;

const ALLOWED_PROPERTY_KEY_SET = new Set<string>(ALLOWED_PROPERTY_KEYS);

/** PostHog EU ingestion hosts (https only). */
const EU_POSTHOG_HOSTNAMES = new Set(['eu.i.posthog.com', 'eu.posthog.com']);

/** SDK transport keys kept by before_send; not pauta+ health data. */
const BLOCKED_SDK_PROPERTY_KEYS = new Set(['$set', '$set_once', '$group_set', '$active_feature_flags']);

/** posthog-js drops the event after before_send if these properties are removed (ingest 401 without token). */
const INGESTION_REQUIRED_PROPERTY_KEYS = new Set(['token', 'distinct_id']);

function isPostHogTransportProperty(key: string): boolean {
  if (BLOCKED_SDK_PROPERTY_KEYS.has(key)) {
    return false;
  }
  if (INGESTION_REQUIRED_PROPERTY_KEYS.has(key)) {
    return true;
  }
  if (key.startsWith('$')) {
    return true;
  }
  return ALLOWED_PROPERTY_KEY_SET.has(key);
}

export function normalizeEuPostHogHost(rawHost: string): string | null {
  const trimmed = rawHost.trim();
  if (trimmed === '') {
    return null;
  }
  try {
    const url = new URL(trimmed);
    if (url.protocol !== 'https:') {
      return null;
    }
    if (!EU_POSTHOG_HOSTNAMES.has(url.hostname)) {
      return null;
    }
    return url.origin;
  } catch {
    return null;
  }
}
const TELEMETRY_EVENT_SET = new Set<string>(MEDICINE_BOX_SCAN_TELEMETRY_EVENTS);

const technicalUnexpected = {
  ok: false as const,
  kind: 'TECHNICAL' as const,
  code: 'technical.unexpected',
};

export type ScanTelemetryEnv = {
  VITE_POSTHOG_KEY?: string;
  VITE_POSTHOG_HOST?: string;
};

export type ScanTelemetryPostHogClient = {
  init(token: string, config: Partial<PostHogConfig>): void;
  capture(event: string, properties: Record<string, string | number | boolean>): CaptureResult | undefined;
  optOutCapturing(): void;
  optInCapturing(): void;
};

export type CreateMedicineBoxScanTelemetryDeps = {
  env: ScanTelemetryEnv;
  isScanTelemetryConsentGranted: () => Promise<boolean>;
  clientFactory?: () => ScanTelemetryPostHogClient;
};

export type MedicineBoxScanTelemetry = MedicineBoxScanTelemetryPort & {
  optIn(): Promise<void>;
  optOut(): Promise<void>;
};

function configuredProject(env: ScanTelemetryEnv): { key: string; host: string } | null {
  const key = env.VITE_POSTHOG_KEY?.trim() ?? '';
  const host = env.VITE_POSTHOG_HOST?.trim() ?? '';
  if (key === '') {
    return null;
  }
  const apiHost = normalizeEuPostHogHost(host);
  if (!apiHost) {
    return null;
  }
  return { key, host: apiHost };
}

function observationProperties(observation: MedicineBoxScanObservation): Record<string, string | number | boolean> {
  const properties: Record<string, string | number | boolean> = {};
  for (const [key, value] of Object.entries(observation)) {
    if (!ALLOWED_PROPERTY_KEY_SET.has(key)) {
      continue;
    }
    if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') {
      properties[key] = value;
    }
  }
  return properties;
}

export function sanitizeCapture(event: CaptureResult): CaptureResult | null {
  if (!TELEMETRY_EVENT_SET.has(event.event)) {
    return null;
  }
  const properties: Record<string, CaptureResult['properties'][string]> = {};
  for (const [key, value] of Object.entries(event.properties)) {
    if (isPostHogTransportProperty(key)) {
      properties[key] = value;
    }
  }
  return {
    uuid: event.uuid,
    event: event.event,
    properties,
    ...(event.timestamp ? { timestamp: event.timestamp } : {}),
  };
}

function posthogSdkDiagnostics(posthog: {
  is_capturing?: () => boolean;
  has_opted_out_capturing?: () => boolean;
  has_opted_in_capturing?: () => boolean;
}): Record<string, unknown> {
  return {
    isCapturing: posthog.is_capturing?.() ?? null,
    hasOptedOut: posthog.has_opted_out_capturing?.() ?? null,
    hasOptedIn: posthog.has_opted_in_capturing?.() ?? null,
    webViewChromeMajor: webViewChromeMajorFromNavigator(),
  };
}

async function importPostHogModule() {
  const module = await import('posthog-js');
  return module.default;
}

async function createDefaultPostHogClient(): Promise<ScanTelemetryPostHogClient> {
  let posthog: Awaited<ReturnType<typeof importPostHogModule>>;
  try {
    posthog = await importPostHogModule();
    scanTelemetryDevLog('posthog.module.import_ok', { webViewChromeMajor: webViewChromeMajorFromNavigator() });
  } catch (error) {
    scanTelemetryDevError('posthog.module.import_failed', {
      name: error instanceof Error ? error.name : 'unknown',
      message: error instanceof Error ? error.message : 'import failed',
    });
    throw error;
  }
  return {
    init(token, config) {
      posthog.init(token, config);
      scanTelemetryDevLog('posthog.init.called', posthogSdkDiagnostics(posthog));
    },
    capture(event, properties) {
      const result = posthog.capture(event, properties);
      scanTelemetryDevLog('posthog.capture', {
        event,
        captureReturned: result !== undefined,
        ...posthogSdkDiagnostics(posthog),
      });
      if (result === undefined) {
        scanTelemetryDevError('posthog.capture.noop', {
          event,
          hint: 'SDK returned undefined (init, consent, bot UA, before_send drop, or required property such as token removed)',
        });
      }
      return result;
    },
    optOutCapturing() {
      posthog.opt_out_capturing();
      scanTelemetryDevLog('posthog.optOutCapturing', posthogSdkDiagnostics(posthog));
    },
    optInCapturing() {
      posthog.opt_in_capturing({ captureEventName: false });
      scanTelemetryDevLog('posthog.optInCapturing', posthogSdkDiagnostics(posthog));
    },
  };
}

export function createMedicineBoxScanTelemetry(
  deps: CreateMedicineBoxScanTelemetryDeps,
): MedicineBoxScanTelemetry {
  const pending: MedicineBoxScanObservation[] = [];
  let client: ScanTelemetryPostHogClient | null = null;
  let sendEnabled = false;
  let generation = 0;

  const beforeSend: BeforeSendFn = (event) => {
    if (!sendEnabled) {
      scanTelemetryDevLog('before_send.drop', { reason: 'sendDisabled', event: event.event });
      return null;
    }
    const sanitized = sanitizeCapture(event);
    if (sanitized === null) {
      scanTelemetryDevLog('before_send.drop', { reason: 'sanitize', event: event.event });
    } else {
      scanTelemetryDevLog('before_send.allow', { event: event.event });
    }
    return sanitized;
  };

  // persistence: 'memory' keeps distinct_id, $device_id and $session_id in page memory
  // for this WebView load. They are not a pauta+ person identifier.
  // https://posthog.com/docs/libraries/js/persistence
  function initConfig(apiHost: string): Partial<PostHogConfig> {
    const config: Partial<PostHogConfig> = {
      api_host: apiHost,
      autocapture: false,
      disable_session_recording: true,
      capture_pageview: false,
      capture_pageleave: false,
      capture_exceptions: false,
      person_profiles: 'never',
      persistence: 'memory',
      disable_surveys: true,
      disable_product_tours: true,
      advanced_disable_feature_flags: true,
      save_campaign_params: false,
      save_referrer: false,
      before_send: beforeSend,
    };
    if (import.meta.env.DEV) {
      config.debug = true;
      config.loaded = (posthog) => {
        scanTelemetryDevLog('posthog.init.loaded', posthogSdkDiagnostics(posthog));
      };
      config.on_request_error = (response) => {
        scanTelemetryDevError('posthog.request_error', {
          statusCode: response.statusCode,
          textLength: typeof response.text === 'string' ? response.text.length : 0,
        });
      };
    }
    return config;
  }

  async function ensureClient(project: { key: string; host: string }): Promise<ScanTelemetryPostHogClient> {
    if (client) {
      return client;
    }
    const created = deps.clientFactory ? deps.clientFactory() : await createDefaultPostHogClient();
    created.init(project.key, initConfig(project.host));
    client = created;
    return created;
  }

  function dropPending(): void {
    generation += 1;
    pending.length = 0;
    sendEnabled = false;
  }

  async function optOut(): Promise<void> {
    scanTelemetryDevLog('adapter.optOut', { queueLength: pending.length, sendEnabled });
    dropPending();
    try {
      client?.optOutCapturing();
    } catch (error) {
      sendEnabled = false;
      scanTelemetryDevError('adapter.optOut.error', {
        name: error instanceof Error ? error.name : 'unknown',
      });
    }
  }

  async function optIn(): Promise<void> {
    sendEnabled = true;
    scanTelemetryDevLog('adapter.optIn', { clientReady: client !== null, sendEnabled: true });
    try {
      client?.optInCapturing();
    } catch (error) {
      sendEnabled = true;
      scanTelemetryDevError('adapter.optIn.error', {
        name: error instanceof Error ? error.name : 'unknown',
      });
    }
  }

  async function flush(project: { key: string; host: string }, generationAtStart: number) {
    const sdk = await ensureClient(project);
    while (pending.length > 0) {
      if (generation !== generationAtStart) {
        pending.length = 0;
        return { ok: true as const, value: undefined };
      }
      const stillGranted = await deps.isScanTelemetryConsentGranted();
      if (!stillGranted || generation !== generationAtStart) {
        scanTelemetryDevLog('flush.abort', {
          stillGranted,
          generation,
          generationAtStart,
          queueLength: pending.length,
        });
        dropPending();
        try {
          sdk.optOutCapturing();
        } catch {
          sendEnabled = false;
        }
        return { ok: true as const, value: undefined };
      }
      const next = pending[0];
      if (!next) {
        break;
      }
      sendEnabled = true;
      sdk.optInCapturing();
      scanTelemetryDevLog('flush.capture', {
        event: next.event,
        queueLengthBeforeShift: pending.length,
        generation,
        generationAtStart,
      });
      let captureResult: CaptureResult | undefined;
      try {
        captureResult = sdk.capture(next.event, observationProperties(next));
      } catch (error) {
        scanTelemetryDevError('flush.capture.error', {
          event: next.event,
          name: error instanceof Error ? error.name : 'unknown',
        });
        return technicalUnexpected;
      }
      if (captureResult === undefined) {
        scanTelemetryDevError('flush.capture.noop', { event: next.event });
        return technicalUnexpected;
      }
      if (generation !== generationAtStart) {
        pending.length = 0;
        sendEnabled = false;
        return { ok: true as const, value: undefined };
      }
      pending.shift();
    }
    return { ok: true as const, value: undefined };
  }

  return {
    optIn,
    optOut,
    async record(observation) {
      const validated = validateMedicineBoxScanObservation(observation);
      if ('kind' in validated) {
        return { ok: false, kind: validated.kind, code: validated.code };
      }
      const generationAtStart = generation;
      let granted = false;
      try {
        granted = await deps.isScanTelemetryConsentGranted();
      } catch (error) {
        scanTelemetryDevError('record.consent.error', {
          name: error instanceof Error ? error.name : 'unknown',
        });
        return technicalUnexpected;
      }
      scanTelemetryDevLog('record.consent', { granted, event: validated.event });
      if (!granted || generation !== generationAtStart) {
        scanTelemetryDevLog('record.skip', {
          reason: !granted ? 'consentNotGranted' : 'generationChanged',
          event: validated.event,
        });
        dropPending();
        try {
          client?.optOutCapturing();
        } catch (error) {
          sendEnabled = false;
          scanTelemetryDevError('record.optOut.error', {
            name: error instanceof Error ? error.name : 'unknown',
          });
        }
        return { ok: true, value: undefined };
      }
      const project = configuredProject(deps.env);
      if (!project) {
        scanTelemetryDevLog('record.skip', { reason: 'projectNotConfigured', event: validated.event });
        return { ok: true, value: undefined };
      }
      pending.push(validated);
      scanTelemetryDevLog('record.enqueued', {
        event: validated.event,
        queueLength: pending.length,
      });
      try {
        return await flush(project, generationAtStart);
      } catch (error) {
        scanTelemetryDevError('record.flush.error', {
          name: error instanceof Error ? error.name : 'unknown',
        });
        return technicalUnexpected;
      }
    },
  };
}
