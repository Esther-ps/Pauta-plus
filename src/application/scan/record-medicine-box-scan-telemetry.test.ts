import { describe, expect, it } from 'vitest';
import type { MedicineBoxScanTelemetryPort } from '../../domain/scan/medicine-box-scan-telemetry-port.js';
import type { MedicineBoxScanObservation } from '../../domain/scan/medicine-box-scan-telemetry.js';
import { recordMedicineBoxScanTelemetry } from './record-medicine-box-scan-telemetry.js';

const started: MedicineBoxScanObservation = {
  event: 'session_started',
  recognitionAvailable: true,
};

function createPort(
  record: MedicineBoxScanTelemetryPort['record'],
): MedicineBoxScanTelemetryPort & { calls: unknown[] } {
  const calls: unknown[] = [];
  return {
    calls,
    async record(observation) {
      calls.push(observation);
      return record(observation);
    },
  };
}

describe('recordMedicineBoxScanTelemetry', () => {
  it('records a valid observation', async () => {
    const telemetry = createPort(async () => ({ ok: true, value: undefined }));

    const result = await recordMedicineBoxScanTelemetry({ telemetry }, started);

    expect(result).toEqual({ ok: true, value: undefined });
    expect(telemetry.calls).toEqual([started]);
  });

  it('rejects an extra property before the port records it', async () => {
    const telemetry = createPort(async () => ({ ok: true, value: undefined }));

    const result = await recordMedicineBoxScanTelemetry(
      { telemetry },
      { ...started, rawText: 'ASPIRINA' },
    );

    expect(result).toEqual({ ok: false, kind: 'VALIDATION', code: 'scan.telemetry_invalid' });
    expect(telemetry.calls).toEqual([]);
  });

  it('returns a technical failure when the port throws', async () => {
    const telemetry = createPort(async () => {
      throw new Error('posthog down');
    });

    const result = await recordMedicineBoxScanTelemetry({ telemetry }, started);

    expect(result).toEqual({ ok: false, kind: 'TECHNICAL', code: 'technical.unexpected' });
  });
});
