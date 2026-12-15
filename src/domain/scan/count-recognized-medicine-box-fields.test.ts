import { describe, expect, it } from 'vitest';
import { MEDICINE_BOX_DRAFT_FIELD_COUNT, countRecognizedMedicineBoxFields, fieldFillRate } from './count-recognized-medicine-box-fields.js';
import type { MedicineBoxLabel } from './medicine-box-label.js';
import { MEDICINE_BOX_RECOGNITION_METRICS_FIXTURE } from './medicine-box-recognition-metrics-fixture.js';
import { validateMedicineBoxScanObservation } from './medicine-box-scan-telemetry.js';

const incorrectFilledLabel: MedicineBoxLabel = {
  lines: ['texto que no coincide con el envase'],
  commercialName: 'NOMBRE EQUIVOCADO',
  activeIngredient: 'PRINCIPIO EQUIVOCADO',
  concentration: '1 mg',
  presentation: null,
  nationalCode: '   ',
};

describe('countRecognizedMedicineBoxFields', () => {
  it('cuenta campos con texto y no mide acierto ni comparación con CIMA', () => {
    const recognizedFieldCount = countRecognizedMedicineBoxFields(incorrectFilledLabel);
    const rate = fieldFillRate(recognizedFieldCount);
    const validated = validateMedicineBoxScanObservation({
      event: 'attempt_succeeded',
      recognitionAvailable: true,
      attemptIndex: 1,
      ocrDurationMs: 40,
      flowDurationMs: 120,
      recognizedFieldCount,
      expectedFieldCount: MEDICINE_BOX_DRAFT_FIELD_COUNT,
      fieldFillRate: rate,
      captureSource: 'camera',
      ...MEDICINE_BOX_RECOGNITION_METRICS_FIXTURE,
    });

    expect(recognizedFieldCount).toBe(3);
    expect(rate).toBe(0.6);
    expect(validated).toEqual({
      event: 'attempt_succeeded',
      recognitionAvailable: true,
      attemptIndex: 1,
      ocrDurationMs: 40,
      flowDurationMs: 120,
      recognizedFieldCount: 3,
      expectedFieldCount: 5,
      fieldFillRate: 0.6,
      captureSource: 'camera',
      ...MEDICINE_BOX_RECOGNITION_METRICS_FIXTURE,
    });
  });
});
