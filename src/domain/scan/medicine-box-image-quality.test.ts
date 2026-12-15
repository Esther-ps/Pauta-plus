import { describe, expect, it } from 'vitest';
import {
  MEDICINE_BOX_IMAGE_QUALITY_METRICS_SCHEMA_VERSION,
  MEDICINE_BOX_IMAGE_QUALITY_SCORE_MAX,
  buildMedicineBoxRecognitionAttemptMetrics,
  computeMedicineBoxImageQualityFromLuminance,
  countMedicineBoxOcrDetectedLines,
  newMedicineBoxRecognitionAttemptId,
  rgbaToLuminance,
  unavailableMedicineBoxImageQualityMeasure,
  validateMedicineBoxRecognitionAttemptMetrics,
} from './medicine-box-image-quality.js';

describe('countMedicineBoxOcrDetectedLines', () => {
  it('cuenta solo líneas no vacías', () => {
    expect(countMedicineBoxOcrDetectedLines('a\n\n b \n')).toBe(2);
    expect(countMedicineBoxOcrDetectedLines('')).toBe(0);
  });
});

describe('computeMedicineBoxImageQualityFromLuminance', () => {
  it('sube nitidez y contraste frente a un plano uniforme', () => {
    const width = 8;
    const height = 8;
    const flat = new Float64Array(width * height).fill(120);
    const flatScores = computeMedicineBoxImageQualityFromLuminance(flat, width, height);

    const rgba = new Uint8ClampedArray(width * height * 4);
    for (let y = 0; y < height; y += 1) {
      for (let x = 0; x < width; x += 1) {
        const v = x < width / 2 ? 40 : 220;
        const i = (y * width + x) * 4;
        rgba[i] = v;
        rgba[i + 1] = v;
        rgba[i + 2] = v;
        rgba[i + 3] = 255;
      }
    }
    const patterned = rgbaToLuminance(rgba, width, height);
    const patternScores = computeMedicineBoxImageQualityFromLuminance(patterned, width, height);

    expect(patternScores.sharpnessScore).toBeGreaterThan(flatScores.sharpnessScore);
    expect(patternScores.contrastScore).toBeGreaterThan(flatScores.contrastScore);
    expect(flatScores.sharpnessScore).toBeLessThanOrEqual(MEDICINE_BOX_IMAGE_QUALITY_SCORE_MAX);
  });

  it('detecta sobreexposición cuando casi todos los píxeles son brillantes', () => {
    const width = 4;
    const height = 4;
    const bright = new Float64Array(width * height).fill(252);
    const scores = computeMedicineBoxImageQualityFromLuminance(bright, width, height);
    expect(scores.overexposureScore).toBeGreaterThan(8_000);
  });
});

describe('validateMedicineBoxRecognitionAttemptMetrics', () => {
  it('acepta métricas dentro de límites', () => {
    const attemptId = newMedicineBoxRecognitionAttemptId();
    const input = buildMedicineBoxRecognitionAttemptMetrics({
      attemptId,
      measure: {
        status: 'validated',
        imageWidthPx: 800,
        imageHeightPx: 600,
        imageBytes: 120_000,
        durationMs: 11,
        scores: {
          sharpnessScore: 1200,
          brightnessScore: 4500,
          contrastScore: 3000,
          overexposureScore: 50,
        },
      },
      ocrLineCount: 12,
      ocrDurationMs: 90,
    });
    expect(validateMedicineBoxRecognitionAttemptMetrics(input)).toEqual(input);
  });

  it('rechaza puntuaciones cuando el estado es unavailable', () => {
    const attemptId = newMedicineBoxRecognitionAttemptId();
    expect(
      validateMedicineBoxRecognitionAttemptMetrics({
        attemptId,
        imageQualityMetricsSchemaVersion: MEDICINE_BOX_IMAGE_QUALITY_METRICS_SCHEMA_VERSION,
        imageQualityMeasurementStatus: 'unavailable',
        imageWidthPx: 0,
        imageHeightPx: 0,
        imageBytes: 1,
        ocrLineCount: 0,
        imageQualityDurationMs: 1,
        ocrDurationMs: 2,
        sharpnessScore: 1,
      }),
    ).toEqual({ kind: 'VALIDATION', code: 'scan.telemetry_invalid' });
  });

  it('acepta unavailable sin puntuaciones', () => {
    const attemptId = newMedicineBoxRecognitionAttemptId();
    const metrics = buildMedicineBoxRecognitionAttemptMetrics({
      attemptId,
      measure: unavailableMedicineBoxImageQualityMeasure(4, { imageBytes: 100 }),
      ocrLineCount: 0,
      ocrDurationMs: 30,
    });
    expect(validateMedicineBoxRecognitionAttemptMetrics(metrics)).toEqual(metrics);
  });

  it('rechaza attemptId inválido', () => {
    expect(
      validateMedicineBoxRecognitionAttemptMetrics({
        attemptId: 'not-a-uuid',
        imageQualityMetricsSchemaVersion: 2,
        imageQualityMeasurementStatus: 'unavailable',
        imageWidthPx: 1,
        imageHeightPx: 1,
        imageBytes: 1,
        ocrLineCount: 0,
        imageQualityDurationMs: 0,
        ocrDurationMs: 0,
      }),
    ).toEqual({ kind: 'VALIDATION', code: 'scan.telemetry_invalid' });
  });
});