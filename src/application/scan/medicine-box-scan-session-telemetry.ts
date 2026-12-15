import {
  MEDICINE_BOX_DRAFT_FIELD_COUNT,
  countRecognizedMedicineBoxFields,
  fieldFillRate,
} from '../../domain/scan/count-recognized-medicine-box-fields.js';
import { MEDICINE_BOX_OCR_MAX_SESSION_ATTEMPTS } from '../../domain/scan/medicine-box-ocr-guardrails.js';
import {
  MEDICINE_BOX_SCAN_ATTEMPT_ERROR_CODES,
  type MedicineBoxScanAttemptErrorCode,
  type MedicineBoxScanObservation,
} from '../../domain/scan/medicine-box-scan-telemetry.js';

export type { MedicineBoxScanAttemptErrorCode };

export {
  MEDICINE_BOX_DRAFT_FIELD_COUNT,
  MEDICINE_BOX_OCR_MAX_SESSION_ATTEMPTS,
  countRecognizedMedicineBoxFields,
  fieldFillRate,
};

const ATTEMPT_ERROR_CODES = new Set<string>(MEDICINE_BOX_SCAN_ATTEMPT_ERROR_CODES);

export function toMedicineBoxScanAttemptErrorCode(code: string): MedicineBoxScanAttemptErrorCode | null {
  if (code.startsWith('cima.')) {
    return null;
  }
  if (ATTEMPT_ERROR_CODES.has(code)) {
    return code as MedicineBoxScanAttemptErrorCode;
  }
  return 'technical.unexpected';
}

export function buildMedicineBoxScanSessionOutcome(input: {
  attemptCount: number;
  succeededAttemptCount: number;
  lastErrorCode?: MedicineBoxScanAttemptErrorCode;
}): MedicineBoxScanObservation {
  const recognitionAvailable = true as const;
  const { attemptCount, succeededAttemptCount, lastErrorCode } = input;

  if (succeededAttemptCount >= 1) {
    if (lastErrorCode) {
      return {
        event: 'session_completed',
        recognitionAvailable,
        attemptCount,
        succeededAttemptCount,
        errorCode: lastErrorCode,
      };
    }
    return {
      event: 'session_completed',
      recognitionAvailable,
      attemptCount,
      succeededAttemptCount,
    };
  }

  if (attemptCount >= 1 && lastErrorCode) {
    return {
      event: 'session_failed',
      recognitionAvailable,
      attemptCount,
      succeededAttemptCount: 0,
      errorCode: lastErrorCode,
    };
  }

  return {
    event: 'session_cancelled',
    recognitionAvailable,
    attemptCount,
    succeededAttemptCount,
  };
}
