import { describe, expect, it, vi } from 'vitest';
import type { MedicineBoxProductDraft } from '../../application/scan/medicine-box-label-view.js';
import { MEDICINE_BOX_RECOGNITION_METRICS_FIXTURE } from '../../domain/scan/medicine-box-recognition-metrics-fixture.js';
import {
  buildMedicineBoxScanSessionProps,
  type MedicineBoxScanScreenCallbacks,
} from './medicine-box-scan-screen-props.js';

const noopAsync = async () => ({ ok: true as const, value: undefined });

function minimalScan(
  overrides: Partial<MedicineBoxScanScreenCallbacks> = {},
): MedicineBoxScanScreenCallbacks {
  return {
    recognitionAvailable: true,
    onOpenPrivacyInfo: () => undefined,
    onCaptureMedicineBoxImage: async () => ({ cancelled: true }),
    onRecognizeMedicineBox: async () => ({
      ok: false,
      kind: 'VALIDATION',
      code: 'scan.text_missing',
    }),
    onRecordScanTelemetry: noopAsync,
    onDiscardMedicineBoxImage: noopAsync,
    onFindCimaMedicinesForLabel: async () => ({
      ok: true,
      value: { items: [], page: 1, pageSize: 10, totalPages: 0, totalRows: 0 },
    }),
    onTryRestoreMedicineBoxPreview: async () => null,
    ...overrides,
  };
}

const minimalExtensions = {
  onClose: () => undefined,
  onManualRegister: (_draft: MedicineBoxProductDraft) => undefined,
  onSelectCimaNregistro: (_nregistro: string) => undefined,
};

describe('buildMedicineBoxScanSessionProps', () => {
  it('forwards onEnqueueScanEvaluationImage when provided by app bootstrap', () => {
    const onEnqueueScanEvaluationImage = vi.fn();
    const props = buildMedicineBoxScanSessionProps(
      minimalScan({ onEnqueueScanEvaluationImage }),
      minimalExtensions,
    );

    expect(props.onEnqueueScanEvaluationImage).toBe(onEnqueueScanEvaluationImage);
  });

  it('forwards every scan bundle callback required for evaluation image enqueue', () => {
    const onEnqueueScanEvaluationImage = vi.fn();
    const scan = minimalScan({ onEnqueueScanEvaluationImage });
    const props = buildMedicineBoxScanSessionProps(scan, minimalExtensions);

    expect(props.onRecordScanTelemetry).toBe(scan.onRecordScanTelemetry);
    expect(props.onRecognizeMedicineBox).toBe(scan.onRecognizeMedicineBox);
    expect(props.onEnqueueScanEvaluationImage).toBe(onEnqueueScanEvaluationImage);
    expect(props.onTryRestorePreview).toBe(scan.onTryRestoreMedicineBoxPreview);
  });

  it('invokes the enqueue callback when the session dispatches evaluation payloads', () => {
    const onEnqueueScanEvaluationImage = vi.fn();
    const props = buildMedicineBoxScanSessionProps(
      minimalScan({ onEnqueueScanEvaluationImage }),
      minimalExtensions,
    );

    props.onEnqueueScanEvaluationImage?.({
      metrics: MEDICINE_BOX_RECOGNITION_METRICS_FIXTURE,
      outcome: 'succeeded',
      captureSource: 'camera',
      evaluationImagePrepared: {
        evaluationImageDataUrl: 'data:image/jpeg;base64,AA==',
        evaluationImageEncodedBytes: 1,
      },
    });

    expect(onEnqueueScanEvaluationImage).toHaveBeenCalledTimes(1);
  });
});