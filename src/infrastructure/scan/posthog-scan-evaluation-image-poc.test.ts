import { describe, expect, it, vi } from 'vitest';
import { MEDICINE_BOX_RECOGNITION_METRICS_FIXTURE } from '../../domain/scan/medicine-box-recognition-metrics-fixture.js';
import {
  EVALUATION_IMAGE_CAPTURE_JSON_MAX_BYTES,
  MEDICINE_BOX_SCAN_EVALUATION_IMAGE_EVENT,
  buildMedicineBoxScanEvaluationImagePayload,
  evaluationImagePayloadProperties,
  estimatePostHogEvaluationCaptureUtf8Bytes,
  EVALUATION_IMAGE_TEST_JPEG_DATA_URL,
} from '../../domain/scan/medicine-box-scan-evaluation-image.js';
import {
  createMedicineBoxScanPostHogAdapters,
  sanitizeEvaluationCapture,
  type ScanTelemetryPostHogClient,
} from './create-medicine-box-scan-telemetry.js';

const EU_HOST = 'https://eu.i.posthog.com';

describe('PostHog scan_evaluation_image PoC', () => {
  it('mantiene el JSON del capture bajo el tope y conserva attemptId + data URL en before_send', () => {
    const built = buildMedicineBoxScanEvaluationImagePayload({
      metrics: MEDICINE_BOX_RECOGNITION_METRICS_FIXTURE,
      evaluationImageDataUrl: EVALUATION_IMAGE_TEST_JPEG_DATA_URL,
      evaluationImageEncodedBytes: 512,
      outcome: 'failed',
      errorCode: 'scan.text_missing',
      captureSource: 'gallery',
    });
    if ('kind' in built) {
      throw built;
    }

    expect(estimatePostHogEvaluationCaptureUtf8Bytes(built)).toBeLessThan(EVALUATION_IMAGE_CAPTURE_JSON_MAX_BYTES);
    expect(built.attemptId).toBe(MEDICINE_BOX_RECOGNITION_METRICS_FIXTURE.attemptId);
    expect(built.evaluationImageDataUrl.startsWith('data:image/jpeg;base64,')).toBe(true);

    const sanitized = sanitizeEvaluationCapture({
      uuid: '00000000-0000-4000-8000-000000000099',
      event: MEDICINE_BOX_SCAN_EVALUATION_IMAGE_EVENT,
      properties: {
        ...evaluationImagePayloadProperties(built),
        token: 'phc_test',
        distinct_id: 'anon',
        commercialName: 'must drop',
      },
    });
    expect(sanitized?.properties.evaluationImageDataUrl).toBe(built.evaluationImageDataUrl);
    expect(sanitized?.properties.attemptId).toBe(built.attemptId);
    expect(sanitized?.properties).not.toHaveProperty('commercialName');
  });

  it('no envía scan_evaluation_image sin ambos consentimientos ni en reintento de cola', async () => {
    const sdkCaptureEvents: string[] = [];
    const batchAttemptIds: string[] = [];
    const client: ScanTelemetryPostHogClient = {
      init() {},
      capture(event) {
        sdkCaptureEvents.push(event);
        return { uuid: '00000000-0000-4000-8000-000000000001', event, properties: {} };
      },
      optOutCapturing() {},
      optInCapturing() {},
    };

    let telemetryGranted = true;
    let imageGranted = false;

    const adapters = createMedicineBoxScanPostHogAdapters({
      env: { VITE_POSTHOG_KEY: 'phc_test', VITE_POSTHOG_HOST: EU_HOST },
      isScanTelemetryConsentGranted: async () => telemetryGranted,
      isScanEvaluationImageConsentGranted: async () => imageGranted,
      scanEvaluationImagesEnabled: true,
      clientFactory: () => client,
      evaluationBatchTransport: async (_project, payload) => {
        batchAttemptIds.push(payload.attemptId);
        return true;
      },
    });

    const built = buildMedicineBoxScanEvaluationImagePayload({
      metrics: MEDICINE_BOX_RECOGNITION_METRICS_FIXTURE,
      evaluationImageDataUrl: EVALUATION_IMAGE_TEST_JPEG_DATA_URL,
      evaluationImageEncodedBytes: 512,
      outcome: 'succeeded',
    });
    if ('kind' in built) {
      throw built;
    }

    await adapters.evaluationImage.optIn();
    await adapters.evaluationImage.record(built);
    expect(batchAttemptIds).toEqual([]);

    imageGranted = true;
    await adapters.evaluationImage.record(built);
    await vi.waitFor(() => expect(batchAttemptIds).toEqual([built.attemptId]));
    expect(sdkCaptureEvents).toEqual([]);

    batchAttemptIds.length = 0;
    telemetryGranted = false;
    await adapters.evaluationImage.record(built);
    expect(batchAttemptIds).toEqual([]);
  });

  it('no bloquea record de evaluation mientras el batch HTTP sigue en curso', async () => {
    let resolveBatch!: () => void;
    const adapters = createMedicineBoxScanPostHogAdapters({
      env: { VITE_POSTHOG_KEY: 'phc_test', VITE_POSTHOG_HOST: EU_HOST },
      isScanTelemetryConsentGranted: async () => true,
      isScanEvaluationImageConsentGranted: async () => true,
      scanEvaluationImagesEnabled: true,
      clientFactory: () => ({
        init() {},
        capture() {
          return { uuid: '3', event: 'session_started', properties: {} };
        },
        optOutCapturing() {},
        optInCapturing() {},
      }),
      evaluationBatchTransport: () =>
        new Promise<boolean>((resolve) => {
          resolveBatch = () => resolve(true);
        }),
    });

    const built = buildMedicineBoxScanEvaluationImagePayload({
      metrics: MEDICINE_BOX_RECOGNITION_METRICS_FIXTURE,
      evaluationImageDataUrl: EVALUATION_IMAGE_TEST_JPEG_DATA_URL,
      evaluationImageEncodedBytes: 512,
      outcome: 'succeeded',
    });
    if ('kind' in built) {
      throw built;
    }

    await adapters.evaluationImage.optIn();
    await expect(adapters.evaluationImage.record(built)).resolves.toEqual({ ok: true, value: undefined });
    resolveBatch();
  });
});

const runLivePoc = process.env.RUN_POSTHOG_EVALUATION_POC === '1';
const liveKey = process.env.VITE_POSTHOG_KEY?.trim();
const liveHost = process.env.VITE_POSTHOG_HOST?.trim();

describe.skipIf(!runLivePoc || !liveKey || !liveHost)('PostHog scan_evaluation_image live PoC', () => {
  it('recibe scan_evaluation_image en PostHog EU', async () => {
    const built = buildMedicineBoxScanEvaluationImagePayload({
      metrics: {
        ...MEDICINE_BOX_RECOGNITION_METRICS_FIXTURE,
        attemptId: crypto.randomUUID(),
      },
      evaluationImageDataUrl: EVALUATION_IMAGE_TEST_JPEG_DATA_URL,
      evaluationImageEncodedBytes: 512,
      outcome: 'failed',
      errorCode: 'scan.text_missing',
      captureSource: 'camera',
    });
    if ('kind' in built) {
      throw built;
    }

    const body = {
      api_key: liveKey,
      batch: [
        {
          event: MEDICINE_BOX_SCAN_EVALUATION_IMAGE_EVENT,
          properties: {
            ...evaluationImagePayloadProperties(built),
            $geoip_disable: true,
          },
          distinct_id: 'pauta-evaluation-poc',
        },
      ],
    };

    const host = liveHost as string;
    const response = await fetch(`${host.replace(/\/$/, '')}/batch/`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    expect(response.ok).toBe(true);
    expect(estimatePostHogEvaluationCaptureUtf8Bytes(built)).toBeLessThan(EVALUATION_IMAGE_CAPTURE_JSON_MAX_BYTES);
  });
});