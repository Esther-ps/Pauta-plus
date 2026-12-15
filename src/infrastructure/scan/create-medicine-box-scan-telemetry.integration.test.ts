import { describe, expect, it } from 'vitest';
import type { CaptureResult, PostHogConfig } from 'posthog-js';
import { MEDICINE_BOX_DRAFT_FIELD_COUNT, fieldFillRate } from '../../domain/scan/count-recognized-medicine-box-fields.js';
import { MEDICINE_BOX_RECOGNITION_METRICS_FIXTURE } from '../../domain/scan/medicine-box-recognition-metrics-fixture.js';
import {
  createMedicineBoxScanTelemetry,
  type ScanTelemetryPostHogClient,
} from './create-medicine-box-scan-telemetry.js';

const EU_HOST = 'https://eu.i.posthog.com';

const succeededAttempt = {
  event: 'attempt_succeeded' as const,
  recognitionAvailable: true as const,
  attemptIndex: 1,
  ocrDurationMs: 40,
  flowDurationMs: 120,
  recognizedFieldCount: 3,
  expectedFieldCount: MEDICINE_BOX_DRAFT_FIELD_COUNT,
  fieldFillRate: fieldFillRate(3),
  captureSource: 'camera' as const,
  ...MEDICINE_BOX_RECOGNITION_METRICS_FIXTURE,
};

function recordingClient(): {
  client: ScanTelemetryPostHogClient;
  initCalls: Array<{ token: string; config: Partial<PostHogConfig> }>;
  captured: Array<{ event: string; properties: Record<string, string | number | boolean> }>;
} {
  const initCalls: Array<{ token: string; config: Partial<PostHogConfig> }> = [];
  const captured: Array<{ event: string; properties: Record<string, string | number | boolean> }> = [];
  const client: ScanTelemetryPostHogClient = {
    init(token, config) {
      initCalls.push({ token, config });
    },
    capture(event, properties) {
      captured.push({ event, properties: { ...properties } });
      return { uuid: '00000000-0000-4000-8000-000000000001', event, properties };
    },
    optOutCapturing() {
      return undefined;
    },
    optInCapturing() {
      return undefined;
    },
  };
  return { client, initCalls, captured };
}

describe('createMedicineBoxScanTelemetry payload', () => {
  it('envía attempt_succeeded solo con propiedades permitidas al host EU', async () => {
    const recorder = recordingClient();
    const telemetry = createMedicineBoxScanTelemetry({
      env: { VITE_POSTHOG_KEY: 'phc_test_project', VITE_POSTHOG_HOST: EU_HOST },
      isScanTelemetryConsentGranted: async () => true,
      clientFactory: () => recorder.client,
    });

    const result = await telemetry.record(succeededAttempt);

    expect(result).toEqual({ ok: true, value: undefined });
    expect(recorder.initCalls).toHaveLength(1);
    const config = recorder.initCalls[0]?.config;
    expect(config?.api_host).toBe(EU_HOST);
    expect(config?.autocapture).toBe(false);
    expect(config?.disable_session_recording).toBe(true);
    expect(config?.capture_pageview).toBe(false);
    expect(config?.capture_pageleave).toBe(false);
    expect(config?.person_profiles).toBe('never');
    expect(config?.persistence).toBe('memory');
    expect(config?.capture_exceptions).toBe(false);
    expect(config?.defaults).toBeUndefined();
    expect(recorder.captured).toEqual([
      {
        event: 'attempt_succeeded',
        properties: {
          recognitionAvailable: true,
          attemptIndex: 1,
          ocrDurationMs: 40,
          flowDurationMs: 120,
          recognizedFieldCount: 3,
          expectedFieldCount: 5,
          fieldFillRate: 0.6,
          captureSource: 'camera',
          ...MEDICINE_BOX_RECOGNITION_METRICS_FIXTURE,
        },
      },
    ]);

    const beforeSend = config?.before_send;
    if (typeof beforeSend !== 'function') {
      throw new Error('expected before_send');
    }
    const sanitized = beforeSend({
      uuid: '00000000-0000-4000-8000-000000000002',
      event: 'attempt_succeeded',
      properties: {
        recognitionAvailable: true,
        attemptIndex: 1,
        $lib: 'web',
        $device_id: 'device-1',
        distinct_id: 'anon-1',
        token: 'phc_test_project',
        commercialName: 'Aspirina',
        rawText: 'IBUPROFENO 600',
      },
      $set: { name: 'Aspirina' },
    });
    expect(sanitized?.properties).toEqual({
      recognitionAvailable: true,
      attemptIndex: 1,
      distinct_id: 'anon-1',
      token: 'phc_test_project',
      $device_id: 'device-1',
      $lib: 'web',
      $geoip_disable: true,
    });
    const strippedUrl = beforeSend({
      uuid: '00000000-0000-4000-8000-000000000004',
      event: 'session_started',
      properties: {
        recognitionAvailable: true,
        token: 'phc_test_project',
        $current_url: 'https://localhost/products',
      },
    });
    expect(strippedUrl?.properties.$current_url).toBeUndefined();
    expect(strippedUrl?.properties.token).toBe('phc_test_project');
    expect(strippedUrl?.properties.$geoip_disable).toBe(true);
    expect(sanitized).not.toHaveProperty('$set');
    expect(JSON.stringify(sanitized)).not.toMatch(/Aspirina|IBUPROFENO/);
    expect(
      beforeSend({
        uuid: '00000000-0000-4000-8000-000000000003',
        event: '$pageview',
        properties: { commercialName: 'Aspirina' },
      }),
    ).toBeNull();
  });

  it('rechaza hosts fuera de la región EU', async () => {
    const recorder = recordingClient();
    const telemetry = createMedicineBoxScanTelemetry({
      env: { VITE_POSTHOG_KEY: 'phc_test_project', VITE_POSTHOG_HOST: 'https://us.i.posthog.com' },
      isScanTelemetryConsentGranted: async () => true,
      clientFactory: () => recorder.client,
    });
    await telemetry.record(succeededAttempt);
    expect(recorder.initCalls).toHaveLength(0);
    expect(recorder.captured).toHaveLength(0);
  });

  it('no inicializa el cliente sin consentimiento o sin proyecto', async () => {
    const withoutConsent = recordingClient();
    const blocked = createMedicineBoxScanTelemetry({
      env: { VITE_POSTHOG_KEY: 'phc_test_project', VITE_POSTHOG_HOST: EU_HOST },
      isScanTelemetryConsentGranted: async () => false,
      clientFactory: () => withoutConsent.client,
    });
    await blocked.record({ event: 'session_started', recognitionAvailable: true });
    expect(withoutConsent.initCalls).toHaveLength(0);
    expect(withoutConsent.captured).toHaveLength(0);

    const withoutProject = recordingClient();
    const unconfigured = createMedicineBoxScanTelemetry({
      env: { VITE_POSTHOG_KEY: '  ', VITE_POSTHOG_HOST: '' },
      isScanTelemetryConsentGranted: async () => true,
      clientFactory: () => withoutProject.client,
    });
    await unconfigured.record(succeededAttempt);
    expect(withoutProject.initCalls).toHaveLength(0);
    expect(withoutProject.captured).toHaveLength(0);
  });

  it('rechaza propiedades ajenas al canal antes de capturar', async () => {
    const recorder = recordingClient();
    const telemetry = createMedicineBoxScanTelemetry({
      env: { VITE_POSTHOG_KEY: 'phc_test_project', VITE_POSTHOG_HOST: EU_HOST },
      isScanTelemetryConsentGranted: async () => true,
      clientFactory: () => recorder.client,
    });

    const payload: unknown = {
      ...succeededAttempt,
      commercialName: 'Aspirina',
    };
    const result = await telemetry.record(payload as typeof succeededAttempt);

    expect(result).toEqual({ ok: false, kind: 'VALIDATION', code: 'scan.telemetry_invalid' });
    expect(recorder.captured).toHaveLength(0);
  });

  it('vacía la cola y deja de enviar al retirar el consentimiento', async () => {
    let failCapture = true;
    const sent: string[] = [];
    const client: ScanTelemetryPostHogClient = {
      init() {
        return undefined;
      },
      capture(event, properties) {
        if (failCapture) {
          throw new Error('offline');
        }
        sent.push(event);
        return { uuid: '00000000-0000-4000-8000-000000000004', event, properties };
      },
      optOutCapturing() {
        return undefined;
      },
    optInCapturing() {
      return undefined;
    },
    };
    let granted = true;
    const telemetry = createMedicineBoxScanTelemetry({
      env: { VITE_POSTHOG_KEY: 'phc_test_project', VITE_POSTHOG_HOST: EU_HOST },
      isScanTelemetryConsentGranted: async () => granted,
      clientFactory: () => client,
    });

    const failed = await telemetry.record(succeededAttempt);
    expect(failed).toEqual({ ok: false, kind: 'TECHNICAL', code: 'technical.unexpected' });
    expect(sent).toEqual([]);

    granted = false;
    await telemetry.optOut();
    failCapture = false;
    granted = true;
    await telemetry.optIn();
    await telemetry.record({ event: 'session_started', recognitionAvailable: true });

    expect(sent).toEqual(['session_started']);
  });

  it('mantiene la cola si capture no devuelve resultado y reintenta en el siguiente flush', async () => {
    const sent: string[] = [];
    let captureReturnsUndefined = true;
    const client: ScanTelemetryPostHogClient = {
      init() {
        return undefined;
      },
      capture(event) {
        if (captureReturnsUndefined) {
          captureReturnsUndefined = false;
          return undefined;
        }
        sent.push(event);
        return { uuid: '00000000-0000-4000-8000-000000000099', event, properties: {} };
      },
      optOutCapturing() {
        return undefined;
      },
      optInCapturing() {
        return undefined;
      },
    };
    const telemetry = createMedicineBoxScanTelemetry({
      env: { VITE_POSTHOG_KEY: 'phc_test_project', VITE_POSTHOG_HOST: EU_HOST },
      isScanTelemetryConsentGranted: async () => true,
      clientFactory: () => client,
    });

    const failed = await telemetry.record({ event: 'session_started', recognitionAvailable: true });
    expect(failed).toEqual({ ok: false, kind: 'TECHNICAL', code: 'technical.unexpected' });
    expect(sent).toEqual([]);

    const ok = await telemetry.record(succeededAttempt);
    expect(ok).toEqual({ ok: true, value: undefined });
    expect(sent).toEqual(['session_started', 'attempt_succeeded']);
  });

  it('before_send descarta lo ya aceptado por el cliente cuando el envío queda apagado', async () => {
    const recorder = recordingClient();
    const telemetry = createMedicineBoxScanTelemetry({
      env: { VITE_POSTHOG_KEY: 'phc_test_project', VITE_POSTHOG_HOST: EU_HOST },
      isScanTelemetryConsentGranted: async () => true,
      clientFactory: () => recorder.client,
    });
    await telemetry.record({ event: 'session_started', recognitionAvailable: true });
    const beforeSend = recorder.initCalls[0]?.config.before_send;
    if (typeof beforeSend !== 'function') {
      throw new Error('expected before_send');
    }
    const pending: CaptureResult = {
      uuid: '00000000-0000-4000-8000-000000000005',
      event: 'session_started',
      properties: { recognitionAvailable: true },
    };
    expect(beforeSend(pending)?.event).toBe('session_started');
    await telemetry.optOut();
    expect(beforeSend(pending)).toBeNull();
  });
});
