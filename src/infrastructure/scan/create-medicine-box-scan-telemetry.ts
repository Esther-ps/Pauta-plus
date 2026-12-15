import type { BeforeSendFn, CaptureResult, PostHogConfig } from 'posthog-js';
import type { MedicineBoxScanTelemetryPort } from '../../domain/scan/medicine-box-scan-telemetry-port.js';
import { RECOGNITION_ATTEMPT_METRIC_KEYS } from '../../domain/scan/medicine-box-image-quality.js';
import type { MedicineBoxScanEvaluationImagePort } from '../../domain/scan/medicine-box-scan-evaluation-image-port.js';
import {
  EVALUATION_IMAGE_PROPERTY_KEYS,
  MEDICINE_BOX_SCAN_EVALUATION_IMAGE_EVENT,
  evaluationImagePayloadProperties,
  validateMedicineBoxScanEvaluationImagePayload,
  type MedicineBoxScanEvaluationImagePayload,
} from '../../domain/scan/medicine-box-scan-evaluation-image.js';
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
  ...RECOGNITION_ATTEMPT_METRIC_KEYS,
] as const;

const ALLOWED_PROPERTY_KEY_SET = new Set<string>(ALLOWED_PROPERTY_KEYS);

const EVALUATION_ALLOWED_PROPERTY_KEY_SET = new Set<string>(EVALUATION_IMAGE_PROPERTY_KEYS);

/** PostHog EU ingestion hosts (https only). */
const EU_POSTHOG_HOSTNAMES = new Set(['eu.i.posthog.com', 'eu.posthog.com']);

/** posthog-js drops the event after before_send if these properties are removed (ingest 401 without token). */
const INGESTION_REQUIRED_PROPERTY_KEYS = new Set(['token', 'distinct_id']);

/** Closed SDK transport metadata allowed through before_send (not pauta+ health data). */
const ALLOWED_SDK_METADATA_PROPERTY_KEYS = new Set([
  '$lib',
  '$lib_version',
  '$device_id',
  '$session_id',
  '$window_id',
  '$process_person_profile',
  '$geoip_disable',
]);

function isPostHogTransportProperty(key: string): boolean {
  if (INGESTION_REQUIRED_PROPERTY_KEYS.has(key)) {
    return true;
  }
  if (ALLOWED_SDK_METADATA_PROPERTY_KEYS.has(key)) {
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
const EVALUATION_EVENT_SET = new Set<string>([MEDICINE_BOX_SCAN_EVALUATION_IMAGE_EVENT]);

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

export type EvaluationImageBatchTransport = (
  project: { key: string; host: string },
  payload: MedicineBoxScanEvaluationImagePayload,
  distinctId: string,
) => Promise<boolean>;

export type CreateMedicineBoxScanTelemetryDeps = {
  env: ScanTelemetryEnv;
  isScanTelemetryConsentGranted: () => Promise<boolean>;
  isScanEvaluationImageConsentGranted?: () => Promise<boolean>;
  scanEvaluationImagesEnabled?: boolean;
  clientFactory?: () => ScanTelemetryPostHogClient;
  evaluationBatchTransport?: EvaluationImageBatchTransport;
};

export type MedicineBoxScanTelemetryController = MedicineBoxScanTelemetryPort & {
  optIn(): Promise<void>;
  optOut(): Promise<void>;
};

export type MedicineBoxScanEvaluationImageController = MedicineBoxScanEvaluationImagePort & {
  optIn(): Promise<void>;
  optOut(): Promise<void>;
};

export type MedicineBoxScanPostHogAdapters = {
  telemetry: MedicineBoxScanTelemetryController;
  evaluationImage: MedicineBoxScanEvaluationImageController;
};

/** @deprecated alias for gradual migration in tests */
export type MedicineBoxScanTelemetry = MedicineBoxScanTelemetryController;

export function isScanTelemetryPostHogConfigured(env: ScanTelemetryEnv): boolean {
  return configuredProject(env) !== null;
}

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

function isEvaluationTransportProperty(key: string): boolean {
  if (INGESTION_REQUIRED_PROPERTY_KEYS.has(key)) {
    return true;
  }
  if (ALLOWED_SDK_METADATA_PROPERTY_KEYS.has(key)) {
    return true;
  }
  return EVALUATION_ALLOWED_PROPERTY_KEY_SET.has(key);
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
  properties.$geoip_disable = true;
  return {
    uuid: event.uuid,
    event: event.event,
    properties,
    ...(event.timestamp ? { timestamp: event.timestamp } : {}),
  };
}

export function sanitizeEvaluationCapture(event: CaptureResult): CaptureResult | null {
  if (!EVALUATION_EVENT_SET.has(event.event)) {
    return null;
  }
  const properties: Record<string, CaptureResult['properties'][string]> = {};
  for (const [key, value] of Object.entries(event.properties)) {
    if (isEvaluationTransportProperty(key)) {
      properties[key] = value;
    }
  }
  properties.$geoip_disable = true;
  return {
    uuid: event.uuid,
    event: event.event,
    properties,
    ...(event.timestamp ? { timestamp: event.timestamp } : {}),
  };
}

async function defaultEvaluationImageBatchTransport(
  project: { key: string; host: string },
  payload: MedicineBoxScanEvaluationImagePayload,
  distinctId: string,
): Promise<boolean> {
  const body = {
    api_key: project.key,
    batch: [
      {
        event: MEDICINE_BOX_SCAN_EVALUATION_IMAGE_EVENT,
        properties: {
          ...evaluationImagePayloadProperties(payload),
          $geoip_disable: true,
        },
        distinct_id: distinctId,
      },
    ],
  };
  const response = await fetch(`${project.host.replace(/\/$/, '')}/batch/`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  return response.ok;
}

async function createDefaultPostHogClient(): Promise<ScanTelemetryPostHogClient> {
  const { default: posthog } = await import('posthog-js');
  return {
    init(token, config) {
      posthog.init(token, config);
    },
    capture(event, properties) {
      return posthog.capture(event, properties);
    },
    optOutCapturing() {
      posthog.opt_out_capturing();
    },
    optInCapturing() {
      posthog.opt_in_capturing({ captureEventName: false });
    },
  };
}

export function createMedicineBoxScanPostHogAdapters(
  deps: CreateMedicineBoxScanTelemetryDeps,
): MedicineBoxScanPostHogAdapters {
  const isScanEvaluationImageConsentGranted =
    deps.isScanEvaluationImageConsentGranted ?? (async () => false);
  const scanEvaluationImagesEnabled = deps.scanEvaluationImagesEnabled ?? false;

  const pending: MedicineBoxScanObservation[] = [];
  const pendingEvaluation: MedicineBoxScanEvaluationImagePayload[] = [];
  let client: ScanTelemetryPostHogClient | null = null;
  let sendEnabled = false;
  let generation = 0;
  let evalGeneration = 0;
  let evaluationDistinctId: string | null = null;
  const evaluationBatchTransport = deps.evaluationBatchTransport ?? defaultEvaluationImageBatchTransport;

  const beforeSend: BeforeSendFn = (event) => {
    if (EVALUATION_EVENT_SET.has(event.event)) {
      return null;
    }
    if (!sendEnabled) {
      return null;
    }
    return sanitizeCapture(event);
  };

  // persistence: 'memory' keeps distinct_id, $device_id and $session_id in page memory
  // for this WebView load. They are not a pauta+ person identifier.
  // https://posthog.com/docs/libraries/js/persistence
  function initConfig(apiHost: string): Partial<PostHogConfig> {
    return {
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
  }

  async function ensureClient(project: { key: string; host: string }): Promise<ScanTelemetryPostHogClient> {
    if (client) {
      return client;
    }
    const created = deps.clientFactory ? deps.clientFactory() : await createDefaultPostHogClient();
    created.init(project.key, initConfig(project.host));
    client = created;
    return client;
  }

  function dropPending(): void {
    generation += 1;
    pending.length = 0;
    sendEnabled = false;
  }

  function dropEvaluationPending(): void {
    evalGeneration += 1;
    pendingEvaluation.length = 0;
    evaluationDistinctId = null;
  }

  function evaluationDistinctIdForSend(): string {
    if (evaluationDistinctId === null) {
      evaluationDistinctId = crypto.randomUUID();
    }
    return evaluationDistinctId;
  }

  async function evaluationSendAllowed(): Promise<boolean> {
    if (!scanEvaluationImagesEnabled) {
      return false;
    }
    const [telemetryGranted, imageGranted] = await Promise.all([
      deps.isScanTelemetryConsentGranted(),
      isScanEvaluationImageConsentGranted(),
    ]);
    return telemetryGranted && imageGranted;
  }

  async function optOut(): Promise<void> {
    dropPending();
    dropEvaluationPending();
    try {
      client?.optOutCapturing();
    } catch {
      sendEnabled = false;
    }
  }

  async function optIn(): Promise<void> {
    sendEnabled = true;
    try {
      client?.optInCapturing();
    } catch {
      sendEnabled = true;
    }
  }

  async function optOutEvaluationImage(): Promise<void> {
    dropEvaluationPending();
  }

  async function optInEvaluationImage(): Promise<void> {
    // Consent re-grant; transport stays separate from posthog-js metrics queue.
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
        dropPending();
        dropEvaluationPending();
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
      let captureResult: CaptureResult | undefined;
      try {
        captureResult = sdk.capture(next.event, observationProperties(next));
      } catch {
        return technicalUnexpected;
      }
      if (captureResult === undefined) {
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

  async function flushEvaluation(project: { key: string; host: string }, generationAtStart: number) {
    while (pendingEvaluation.length > 0) {
      if (evalGeneration !== generationAtStart) {
        pendingEvaluation.length = 0;
        return { ok: true as const, value: undefined };
      }
      let allowed = false;
      try {
        allowed = await evaluationSendAllowed();
      } catch {
        return technicalUnexpected;
      }
      if (!allowed || evalGeneration !== generationAtStart) {
        dropEvaluationPending();
        return { ok: true as const, value: undefined };
      }
      const next = pendingEvaluation[0];
      if (!next) {
        break;
      }
      const distinctId = evaluationDistinctIdForSend();
      let delivered = false;
      try {
        delivered = await evaluationBatchTransport(project, next, distinctId);
      } catch {
        return technicalUnexpected;
      }
      if (!delivered) {
        return { ok: true as const, value: undefined };
      }
      if (evalGeneration !== generationAtStart) {
        pendingEvaluation.length = 0;
        return { ok: true as const, value: undefined };
      }
      pendingEvaluation.shift();
    }
    return { ok: true as const, value: undefined };
  }

  const telemetry: MedicineBoxScanTelemetryController = {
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
      } catch {
        return technicalUnexpected;
      }
      if (!granted || generation !== generationAtStart) {
        dropPending();
        dropEvaluationPending();
        try {
          client?.optOutCapturing();
        } catch {
          sendEnabled = false;
        }
        return { ok: true, value: undefined };
      }
      const project = configuredProject(deps.env);
      if (!project) {
        return { ok: true, value: undefined };
      }
      pending.push(validated);
      try {
        return await flush(project, generationAtStart);
      } catch {
        return technicalUnexpected;
      }
    },
  };

  const evaluationImage: MedicineBoxScanEvaluationImageController = {
    optIn: optInEvaluationImage,
    optOut: optOutEvaluationImage,
    async record(payload) {
      if (!scanEvaluationImagesEnabled) {
        return { ok: true, value: undefined };
      }
      const validated = validateMedicineBoxScanEvaluationImagePayload(payload);
      if ('kind' in validated) {
        return { ok: false, kind: validated.kind, code: validated.code };
      }
      const generationAtStart = evalGeneration;
      let allowed = false;
      try {
        allowed = await evaluationSendAllowed();
      } catch {
        return technicalUnexpected;
      }
      if (!allowed || evalGeneration !== generationAtStart) {
        dropEvaluationPending();
        return { ok: true, value: undefined };
      }
      const project = configuredProject(deps.env);
      if (!project) {
        return { ok: true, value: undefined };
      }
      pendingEvaluation.push(validated);
      void flushEvaluation(project, generationAtStart).catch(() => technicalUnexpected);
      return { ok: true, value: undefined };
    },
  };

  return { telemetry, evaluationImage };
}

export function createMedicineBoxScanTelemetry(
  deps: CreateMedicineBoxScanTelemetryDeps,
): MedicineBoxScanTelemetryController {
  return createMedicineBoxScanPostHogAdapters(deps).telemetry;
}