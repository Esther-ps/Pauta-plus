import { describe, expect, it } from 'vitest';
import { SCAN_TELEMETRY_PURPOSE_KEY } from '../consent/scan-telemetry-purpose.js';
import { MEDICINE_BOX_DRAFT_FIELD_COUNT, fieldFillRate } from './count-recognized-medicine-box-fields.js';
import {
  MEDICINE_BOX_RECOGNITION_METRICS_FIXTURE,
  MEDICINE_BOX_RECOGNITION_METRICS_UNAVAILABLE_FIXTURE,
} from './medicine-box-recognition-metrics-fixture.js';
import { validateMedicineBoxScanObservation } from './medicine-box-scan-telemetry.js';

describe('validateMedicineBoxScanObservation', () => {
  it('acepta session_started solo con las propiedades del canal', () => {
    expect(
      validateMedicineBoxScanObservation({
        event: 'session_started',
        recognitionAvailable: true,
      }),
    ).toEqual({ event: 'session_started', recognitionAvailable: true });
  });

  it('rechaza una propiedad extra antes de enviar', () => {
    expect(
      validateMedicineBoxScanObservation({
        event: 'session_started',
        recognitionAvailable: true,
        rawText: 'ASPIRINA',
      }),
    ).toEqual({ kind: 'VALIDATION', code: 'scan.telemetry_invalid' });
  });

  it('rechaza un código cima en un intento', () => {
    expect(
      validateMedicineBoxScanObservation({
        event: 'attempt_failed',
        recognitionAvailable: true,
        attemptIndex: 1,
        errorCode: 'cima.not_found',
      }),
    ).toEqual({ kind: 'VALIDATION', code: 'scan.telemetry_invalid' });
  });

  it('rechaza una duración de reconocimiento negativa', () => {
    expect(
      validateMedicineBoxScanObservation({
        event: 'attempt_succeeded',
        recognitionAvailable: true,
        attemptIndex: 1,
        flowDurationMs: 0,
        recognizedFieldCount: 0,
        expectedFieldCount: MEDICINE_BOX_DRAFT_FIELD_COUNT,
        fieldFillRate: fieldFillRate(0),
        captureSource: 'gallery',
        ...MEDICINE_BOX_RECOGNITION_METRICS_FIXTURE,
        ocrDurationMs: -1,
      }),
    ).toEqual({ kind: 'VALIDATION', code: 'scan.telemetry_invalid' });
  });

  it('acepta attempt_succeeded con métricas de calidad de imagen', () => {
    const metrics = MEDICINE_BOX_RECOGNITION_METRICS_FIXTURE;
    expect(
      validateMedicineBoxScanObservation({
        event: 'attempt_succeeded',
        recognitionAvailable: true,
        attemptIndex: 1,
        flowDurationMs: 120,
        recognizedFieldCount: 2,
        expectedFieldCount: MEDICINE_BOX_DRAFT_FIELD_COUNT,
        fieldFillRate: fieldFillRate(2),
        captureSource: 'camera',
        ...metrics,
      }),
    ).toMatchObject({
      event: 'attempt_succeeded',
      attemptId: metrics.attemptId,
      imageQualityMeasurementStatus: 'validated',
    });
  });

  it('acepta attempt_failed con métricas unavailable y captureSource', () => {
    const metrics = MEDICINE_BOX_RECOGNITION_METRICS_UNAVAILABLE_FIXTURE;
    expect(
      validateMedicineBoxScanObservation({
        event: 'attempt_failed',
        recognitionAvailable: true,
        attemptIndex: 1,
        errorCode: 'scan.text_missing',
        captureSource: 'gallery',
        ...metrics,
      }),
    ).toMatchObject({
      event: 'attempt_failed',
      imageQualityMeasurementStatus: 'unavailable',
      captureSource: 'gallery',
    });
  });

  it('acepta session_failed tras intentos fallidos sin revisión', () => {
    expect(
      validateMedicineBoxScanObservation({
        event: 'session_failed',
        recognitionAvailable: true,
        attemptCount: 2,
        succeededAttemptCount: 0,
        errorCode: 'scan.text_missing',
      }),
    ).toEqual({
      event: 'session_failed',
      recognitionAvailable: true,
      attemptCount: 2,
      succeededAttemptCount: 0,
      errorCode: 'scan.text_missing',
    });
  });
});

describe('SCAN_TELEMETRY_PURPOSE_KEY', () => {
  it('identifica la telemetría con una clave propia', () => {
    expect(SCAN_TELEMETRY_PURPOSE_KEY).toBe('scan-telemetry-v2');
  });
});
