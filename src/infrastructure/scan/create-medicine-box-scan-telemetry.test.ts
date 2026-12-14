import { describe, expect, it } from 'vitest';
import { MEDICINE_BOX_DRAFT_FIELD_COUNT, fieldFillRate } from '../../domain/scan/count-recognized-medicine-box-fields.js';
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
};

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
});
