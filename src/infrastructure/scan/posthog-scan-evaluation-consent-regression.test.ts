import { describe, expect, it, vi } from 'vitest';
import { MEDICINE_BOX_RECOGNITION_METRICS_FIXTURE } from '../../domain/scan/medicine-box-recognition-metrics-fixture.js';
import {
  MEDICINE_BOX_SCAN_EVALUATION_IMAGE_EVENT,
  buildMedicineBoxScanEvaluationImagePayload,
  EVALUATION_IMAGE_TEST_JPEG_DATA_URL,
} from '../../domain/scan/medicine-box-scan-evaluation-image.js';
import type { CaptureResult } from 'posthog-js';
import {
  createMedicineBoxScanPostHogAdapters,
  createMedicineBoxScanTelemetry,
  type ScanTelemetryPostHogClient,
} from './create-medicine-box-scan-telemetry.js';

const EU_HOST = 'https://eu.i.posthog.com';

function builtPayload(attemptId: string) {
  const built = buildMedicineBoxScanEvaluationImagePayload({
    metrics: { ...MEDICINE_BOX_RECOGNITION_METRICS_FIXTURE, attemptId },
    evaluationImageDataUrl: EVALUATION_IMAGE_TEST_JPEG_DATA_URL,
    evaluationImageEncodedBytes: 512,
    outcome: 'succeeded',
  });
  if ('kind' in built) {
    throw built;
  }
  return built;
}

describe('scan_evaluation_image consent and offline regression', () => {
  it('does not deliver queued images after evaluation consent is withdrawn before reconnect', async () => {
    const sdkCaptureEvents: string[] = [];
    const client: ScanTelemetryPostHogClient = {
      init() {},
      capture(event) {
        sdkCaptureEvents.push(event);
        return { uuid: '00000000-0000-4000-8000-000000000010', event, properties: {} };
      },
      optOutCapturing() {},
      optInCapturing() {},
    };

    let imageGranted = true;
    let networkUp = false;
    const deliveredAttemptIds: string[] = [];

    const adapters = createMedicineBoxScanPostHogAdapters({
      env: { VITE_POSTHOG_KEY: 'phc_test', VITE_POSTHOG_HOST: EU_HOST },
      isScanTelemetryConsentGranted: async () => true,
      isScanEvaluationImageConsentGranted: async () => imageGranted,
      scanEvaluationImagesEnabled: true,
      clientFactory: () => client,
      evaluationBatchTransport: async (_project, payload) => {
        if (!networkUp) {
          return false;
        }
        deliveredAttemptIds.push(payload.attemptId);
        return true;
      },
    });

    const offlinePayload = builtPayload('2869f3e2-47a5-4bf4-97da-543cf2a84c6f');
    await adapters.evaluationImage.optIn();
    await adapters.evaluationImage.record(offlinePayload);
    await Promise.resolve();
    expect(deliveredAttemptIds).toEqual([]);

    await adapters.evaluationImage.optOut();
    imageGranted = false;
    networkUp = true;

    await adapters.telemetry.record({
      event: 'session_started',
      recognitionAvailable: true,
    });
    await adapters.evaluationImage.record(builtPayload('22222222-2222-4222-8222-222222222222'));
    await vi.waitFor(() => expect(sdkCaptureEvents).toContain('session_started'));
    expect(deliveredAttemptIds).toEqual([]);
    expect(sdkCaptureEvents).not.toContain(MEDICINE_BOX_SCAN_EVALUATION_IMAGE_EVENT);
  });

  it('blocks scan_evaluation_image in posthog-js before_send', async () => {
    const initCalls: Array<{ config: { before_send?: (event: CaptureResult) => CaptureResult | null } }> =
      [];
    const telemetry = createMedicineBoxScanTelemetry({
      env: { VITE_POSTHOG_KEY: 'phc_test', VITE_POSTHOG_HOST: EU_HOST },
      isScanTelemetryConsentGranted: async () => true,
      clientFactory: () => ({
        init(_token, config) {
          initCalls.push({ config: config as { before_send?: (event: CaptureResult) => CaptureResult | null } });
        },
        capture() {
          return { uuid: '1', event: 'session_started', properties: {} };
        },
        optOutCapturing() {},
        optInCapturing() {},
      }),
    });

    await telemetry.record({ event: 'session_started', recognitionAvailable: true });
    const beforeSend = initCalls[0]?.config.before_send;
    expect(
      beforeSend?.({
        uuid: '2',
        event: MEDICINE_BOX_SCAN_EVALUATION_IMAGE_EVENT,
        properties: { attemptId: 'x' },
      }),
    ).toBeNull();
  });
});