import { describe, expect, it } from 'vitest';
import { MEDICINE_BOX_DRAFT_FIELD_COUNT, fieldFillRate } from '../../domain/scan/count-recognized-medicine-box-fields.js';
import { MEDICINE_BOX_RECOGNITION_METRICS_FIXTURE } from '../../domain/scan/medicine-box-recognition-metrics-fixture.js';
import {
  createMedicineBoxScanTelemetry,
  sanitizeCapture,
  type ScanTelemetryPostHogClient,
} from './create-medicine-box-scan-telemetry.js';

const EU_HOST = 'https://eu.i.posthog.com';

const succeededAttempt = {
  event: 'attempt_succeeded' as const,
  recognitionAvailable: true as const,
  attemptIndex: 1,
  flowDurationMs: 120,
  recognizedFieldCount: 3,
  expectedFieldCount: MEDICINE_BOX_DRAFT_FIELD_COUNT,
  fieldFillRate: fieldFillRate(3),
  captureSource: 'camera' as const,
  ...MEDICINE_BOX_RECOGNITION_METRICS_FIXTURE,
};

describe('sanitizeCapture', () => {
  it('conserva token y distinct_id para la ingestión de posthog-js', () => {
    const sanitized = sanitizeCapture({
      uuid: '00000000-0000-4000-8000-000000000020',
      event: 'session_started',
      properties: {
        recognitionAvailable: true,
        token: 'phc_test_project',
        distinct_id: 'anon-1',
        commercialName: 'Ibuprofeno',
      },
    });
    expect(sanitized?.properties.token).toBe('phc_test_project');
    expect(sanitized?.properties.distinct_id).toBe('anon-1');
    expect(sanitized?.properties).not.toHaveProperty('commercialName');
    expect(sanitized?.properties.$geoip_disable).toBe(true);
  });

  it('descarta metadatos $ fuera de la lista cerrada', () => {
    const sanitized = sanitizeCapture({
      uuid: '00000000-0000-4000-8000-000000000021',
      event: 'attempt_succeeded',
      properties: {
        recognitionAvailable: true,
        attemptIndex: 1,
        token: 'phc_test_project',
        $lib: 'web',
        $current_url: 'https://localhost/',
        $ip: '203.0.113.1',
      },
    });
    expect(sanitized?.properties.$lib).toBe('web');
    expect(sanitized?.properties.$current_url).toBeUndefined();
    expect(sanitized?.properties.$ip).toBeUndefined();
    expect(sanitized?.properties.$geoip_disable).toBe(true);
  });

  it('no envía a PostHog el payload GS1, el código nacional ni la imagen del diagnóstico', () => {
    const sanitized = sanitizeCapture({
      uuid: '00000000-0000-4000-8000-000000000022',
      event: 'attempt_succeeded',
      properties: {
        recognitionAvailable: true,
        token: 'phc_test_project',
        distinct_id: 'anon-1',
        rawValue: ']d201084700072897912',
        nationalCode: '728979',
        dataMatrixNationalCodeExtracted: true,
        dataMatrixHasAi01: true,
        dataMatrixCnDiscardReason: 'commercial_gtin',
        gs1Parsed: true,
        evaluationImageDataUrl: 'data:image/jpeg;base64,AAAA',
      },
    });
    expect(sanitized?.properties.recognitionAvailable).toBe(true);
    expect(sanitized?.properties).not.toHaveProperty('rawValue');
    expect(sanitized?.properties).not.toHaveProperty('nationalCode');
    expect(sanitized?.properties).not.toHaveProperty('dataMatrixNationalCodeExtracted');
    expect(sanitized?.properties).not.toHaveProperty('dataMatrixHasAi01');
    expect(sanitized?.properties).not.toHaveProperty('dataMatrixCnDiscardReason');
    expect(sanitized?.properties).not.toHaveProperty('gs1Parsed');
    expect(sanitized?.properties).not.toHaveProperty('evaluationImageDataUrl');
  });
});

describe('createMedicineBoxScanTelemetry', () => {
  it('vacía la cola al retirar el consentimiento y no envía lo pendiente', async () => {
    let offline = true;
    const sent: string[] = [];
    let optedOut = 0;
    const client: ScanTelemetryPostHogClient = {
      init() {
        return undefined;
      },
      capture(event, properties) {
        if (offline) {
          throw new Error('offline');
        }
        sent.push(event);
        return { uuid: '00000000-0000-4000-8000-000000000010', event, properties };
      },
      optOutCapturing() {
        optedOut += 1;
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

    const queued = await telemetry.record(succeededAttempt);
    expect(queued).toEqual({ ok: false, kind: 'TECHNICAL', code: 'technical.unexpected' });
    expect(sent).toEqual([]);

    granted = false;
    await telemetry.optOut();
    offline = false;
    const afterWithdraw = await telemetry.record({
      event: 'session_started',
      recognitionAvailable: true,
    });

    expect(optedOut).toBeGreaterThan(0);
    expect(afterWithdraw).toEqual({ ok: true, value: undefined });
    expect(sent).toEqual([]);
  });

  it('no envía observaciones posteriores si el consentimiento se retira durante el escaneo', async () => {
    const sent: string[] = [];
    const client: ScanTelemetryPostHogClient = {
      init() {
        return undefined;
      },
      capture(event, properties) {
        sent.push(event);
        return { uuid: '00000000-0000-4000-8000-000000000011', event, properties };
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

    await telemetry.record({ event: 'session_started', recognitionAvailable: true });
    granted = false;
    await telemetry.record(succeededAttempt);

    expect(sent).toEqual(['session_started']);
  });

  it('devuelve technical.unexpected si capture no devuelve resultado y conserva la cola', async () => {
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
        return { uuid: '00000000-0000-4000-8000-000000000030', event, properties: {} };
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
});
