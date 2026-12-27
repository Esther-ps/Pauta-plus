import { useEffect, useRef, useState } from 'react';
import type { Result } from '../../application/result.js';
import type { CimaMedicineSummaryPage } from '../../application/cima/preview-cima-product-draft.js';
import type { MedicineBoxCaptureSource } from '../../application/scan/medicine-box-capture-source.js';
import type { MedicineBoxImageHandle } from '../../application/scan/medicine-box-handle-view.js';
import type {
  MedicineBoxLabel,
  MedicineBoxProductDraft,
} from '../../application/scan/medicine-box-label-view.js';
import {
  medicineBoxLabelFromFields,
  productDraftFromMedicineBoxLabel,
} from '../../application/scan/medicine-box-label-view.js';
import type { CaptureMedicineBoxImageResult } from '../../application/scan/capture-medicine-box-image.js';
import {
  initReviewStateFromLabel,
  setReviewField,
  applyCimaEnrichmentToReviewState,
} from '../../application/scan/medicine-box-review-state.js';
import type { EnqueueMedicineBoxScanEvaluationImageInput } from '../../application/scan/enqueue-medicine-box-scan-evaluation-image.js';
import { logScanEvaluationDiag, scanEvaluationDiagReason } from '../../application/scan/scan-evaluation-image-diag.js';
import type { RecognizeMedicineBoxResult } from '../../application/scan/recognize-medicine-box.js';
import type { PreparedMedicineBoxEvaluationImage } from '../../domain/scan/medicine-box-scan-evaluation-image.js';
import type { MedicineBoxScanEvaluationOutcome } from '../../domain/scan/medicine-box-scan-evaluation-image.js';
import type { MedicineBoxBarcodeScanDiag } from '../../domain/scan/medicine-box-barcode-scan-diag.js';
import type { MedicineBoxRecognitionAttemptMetrics } from '../../domain/scan/medicine-box-image-quality.js';
import {
  MEDICINE_BOX_DRAFT_FIELD_COUNT,
  MEDICINE_BOX_OCR_MAX_SESSION_ATTEMPTS,
  buildMedicineBoxScanSessionOutcome,
  countRecognizedMedicineBoxFields,
  fieldFillRate,
  toMedicineBoxScanAttemptErrorCode,
  type MedicineBoxScanAttemptErrorCode,
} from '../../application/scan/medicine-box-scan-session-telemetry.js';
import type { MedicineBoxScanObservation } from '../../application/scan/record-medicine-box-scan-telemetry.js';
import {
  MedicineBoxScanFlow,
  type MedicineBoxReviewFields,
  type MedicineBoxScanPhase,
} from './MedicineBoxScanFlow.js';

export type MedicineBoxScanSessionProps = Readonly<{
  recognitionAvailable: boolean;
  onClose: () => void;
  onOpenPrivacyInfo: () => void;
  onManualRegister: (draft: MedicineBoxProductDraft) => void;
  onSelectCimaNregistro: (nregistro: string) => void;
  onCaptureMedicineBoxImage: (
    source: MedicineBoxCaptureSource,
  ) => Promise<CaptureMedicineBoxImageResult>;
  onRecognizeMedicineBox: (handle: MedicineBoxImageHandle) => Promise<RecognizeMedicineBoxResult>;
  onRecordScanTelemetry: (observation: MedicineBoxScanObservation) => Promise<Result<void>>;
  onEnqueueScanEvaluationImage?: (input: EnqueueMedicineBoxScanEvaluationImageInput) => void;
  onDiscardMedicineBoxImage: (handle: MedicineBoxImageHandle) => Promise<Result<void>>;
  onFindCimaMedicinesForLabel: (
    label: MedicineBoxLabel,
    page?: number,
  ) => Promise<Result<CimaMedicineSummaryPage>>;
  onTryRestorePreview?: () => Promise<Result<{ handle: MedicineBoxImageHandle; previewUri: string }> | null>;
}>;

function reviewFieldsFromLabel(label: MedicineBoxLabel | null): MedicineBoxReviewFields {
  return {
    commercialName: label?.commercialName ?? '',
    activeIngredient: label?.activeIngredient ?? '',
    concentration: label?.concentration ?? '',
    presentation: label?.presentation ?? '',
    nationalCode: label?.nationalCode ?? '',
  };
}

function initialPhase(recognitionAvailable: boolean): MedicineBoxScanPhase {
  return recognitionAvailable ? 'intro' : 'unavailable';
}

type ScanSessionStats = {
  started: boolean;
  sessionStartedAtMs: number;
  outcomeSent: boolean;
  outcomePending: boolean;
  generation: number;
  attemptCount: number;
  succeededAttemptCount: number;
  nextAttemptIndex: number;
  lastErrorCode?: MedicineBoxScanAttemptErrorCode;
  captureSource: MedicineBoxCaptureSource | null;
};

function emptyScanSessionStats(): ScanSessionStats {
  return {
    started: false,
    sessionStartedAtMs: 0,
    outcomeSent: false,
    outcomePending: false,
    generation: 0,
    attemptCount: 0,
    succeededAttemptCount: 0,
    nextAttemptIndex: 1,
    captureSource: null,
  };
}

function flowDurationSinceSessionStart(sessionStartedAtMs: number): number {
  if (sessionStartedAtMs <= 0) {
    return 0;
  }
  return Math.max(0, Math.round(performance.now() - sessionStartedAtMs));
}

export function MedicineBoxScanSession({
  recognitionAvailable,
  onClose,
  onOpenPrivacyInfo,
  onManualRegister,
  onSelectCimaNregistro,
  onCaptureMedicineBoxImage,
  onRecognizeMedicineBox,
  onRecordScanTelemetry,
  onEnqueueScanEvaluationImage,
  onDiscardMedicineBoxImage,
  onFindCimaMedicinesForLabel,
  onTryRestorePreview,
}: MedicineBoxScanSessionProps) {
  const [phase, setPhase] = useState<MedicineBoxScanPhase>(() => initialPhase(recognitionAvailable));
  const [busy, setBusy] = useState(false);
  const [errorCode, setErrorCode] = useState<string | null>(null);
  const [previewUri, setPreviewUri] = useState<string | null>(null);
  const [activeHandle, setActiveHandle] = useState<MedicineBoxImageHandle | null>(null);
  const [label, setLabel] = useState<MedicineBoxLabel | null>(null);
  const [nationalCodeResolutionRequired, setNationalCodeResolutionRequired] = useState(false);
  const [nationalCodeConflict, setNationalCodeConflict] = useState(false);
  const [nationalCodeAmbiguous, setNationalCodeAmbiguous] = useState(false);
  const [ocrNationalCodeHint, setOcrNationalCodeHint] = useState<string | null>(null);
  const [barcodeNationalCodeHint, setBarcodeNationalCodeHint] = useState<string | null>(null);
  const [barcodeNationalCodeCandidates, setBarcodeNationalCodeCandidates] = useState<
    readonly string[]
  >([]);
  const [barcodeScanDiag, setBarcodeScanDiag] = useState<MedicineBoxBarcodeScanDiag | null>(null);
  const [reviewFields, setReviewFields] = useState<MedicineBoxReviewFields>(reviewFieldsFromLabel(null));
  const reviewStateRef = useRef(initReviewStateFromLabel(null));
  const cimaSearchGenerationRef = useRef(0);
  const [cimaLoading, setCimaLoading] = useState(false);
  const [cimaResults, setCimaResults] = useState<CimaMedicineSummaryPage['items']>([]);
  const [cimaPage, setCimaPage] = useState(1);
  const [cimaTotalRows, setCimaTotalRows] = useState(0);
  const statsRef = useRef<ScanSessionStats>(emptyScanSessionStats());
  const busyRef = useRef(false);
  const recordRef = useRef(onRecordScanTelemetry);
  recordRef.current = onRecordScanTelemetry;

  function recordObservation(observation: MedicineBoxScanObservation): void {
    if (!recognitionAvailable) {
      return;
    }
    void recordRef.current(observation).catch(() => undefined);
  }

  function publishSessionOutcome(): void {
    const stats = statsRef.current;
    if (!stats.started || stats.outcomeSent) {
      return;
    }
    stats.outcomeSent = true;
    stats.outcomePending = false;
    recordObservation(buildMedicineBoxScanSessionOutcome(stats));
  }

  function releaseBusy(): void {
    busyRef.current = false;
    if (statsRef.current.outcomePending) {
      publishSessionOutcome();
    }
  }

  function enqueueScanEvaluationImageIfReady(
    outcome: MedicineBoxScanEvaluationOutcome,
    recognitionMetrics: MedicineBoxRecognitionAttemptMetrics | undefined,
    captureSource: MedicineBoxCaptureSource,
    errorCode: MedicineBoxScanAttemptErrorCode | undefined,
    evaluationImagePrepared: PreparedMedicineBoxEvaluationImage | null | undefined,
  ): void {
    if (!onEnqueueScanEvaluationImage) {
      logScanEvaluationDiag('enqueue', { reason: scanEvaluationDiagReason('enqueue_callback_missing') });
      return;
    }
    if (!recognitionMetrics) {
      logScanEvaluationDiag('enqueue', { reason: scanEvaluationDiagReason('enqueue_missing_metrics') });
      return;
    }
    if (!evaluationImagePrepared) {
      logScanEvaluationDiag('enqueue', {
        reason: scanEvaluationDiagReason('enqueue_missing_prepared_image'),
        attemptId: recognitionMetrics.attemptId,
        outcome,
      });
      return;
    }
    if (outcome === 'failed' && !errorCode) {
      logScanEvaluationDiag('enqueue', {
        reason: scanEvaluationDiagReason('enqueue_missing_error_code'),
        attemptId: recognitionMetrics.attemptId,
      });
      return;
    }
    logScanEvaluationDiag('enqueue', {
      reason: scanEvaluationDiagReason('enqueue_dispatch'),
      attemptId: recognitionMetrics.attemptId,
      outcome,
      errorCode: errorCode ?? null,
    });
    onEnqueueScanEvaluationImage({
      metrics: recognitionMetrics,
      outcome,
      errorCode: outcome === 'failed' ? errorCode : undefined,
      captureSource,
      evaluationImagePrepared,
    });
  }

  function noteAttemptFailed(
    code: string,
    recognitionMetrics?: MedicineBoxRecognitionAttemptMetrics,
    captureSourceForAttempt?: MedicineBoxCaptureSource,
    evaluationImagePrepared?: PreparedMedicineBoxEvaluationImage | null,
  ): void {
    const errorCode = toMedicineBoxScanAttemptErrorCode(code);
    if (!errorCode) {
      return;
    }
    const stats = statsRef.current;
    const attemptIndex = stats.nextAttemptIndex;
    stats.nextAttemptIndex += 1;
    stats.attemptCount += 1;
    stats.lastErrorCode = errorCode;
    const captureSource = captureSourceForAttempt ?? stats.captureSource ?? 'camera';
    stats.captureSource = null;
    recordObservation({
      event: 'attempt_failed',
      recognitionAvailable: true,
      attemptIndex,
      errorCode,
      ...(recognitionMetrics ? { captureSource, ...recognitionMetrics } : {}),
    });
    enqueueScanEvaluationImageIfReady(
      'failed',
      recognitionMetrics,
      captureSource,
      errorCode,
      evaluationImagePrepared,
    );
  }

  function noteAttemptSucceeded(
    recognized: MedicineBoxLabel,
    captureSource: MedicineBoxCaptureSource,
    recognitionMetrics: MedicineBoxRecognitionAttemptMetrics,
    evaluationImagePrepared?: PreparedMedicineBoxEvaluationImage | null,
  ): void {
    const stats = statsRef.current;
    const attemptIndex = stats.nextAttemptIndex;
    stats.nextAttemptIndex += 1;
    stats.attemptCount += 1;
    stats.succeededAttemptCount += 1;
    stats.lastErrorCode = undefined;
    stats.captureSource = null;
    const recognizedFieldCount = countRecognizedMedicineBoxFields(recognized);
    const flowDurationMs = flowDurationSinceSessionStart(stats.sessionStartedAtMs);
    recordObservation({
      event: 'attempt_succeeded',
      recognitionAvailable: true,
      attemptIndex,
      flowDurationMs,
      recognizedFieldCount,
      expectedFieldCount: MEDICINE_BOX_DRAFT_FIELD_COUNT,
      fieldFillRate: fieldFillRate(recognizedFieldCount),
      captureSource,
      ...recognitionMetrics,
    });
    enqueueScanEvaluationImageIfReady(
      'succeeded',
      recognitionMetrics,
      captureSource,
      undefined,
      evaluationImagePrepared,
    );
  }

  useEffect(() => {
    if (!recognitionAvailable) {
      return;
    }
    const stats = statsRef.current;
    if (!stats.started) {
      stats.started = true;
      stats.sessionStartedAtMs = performance.now();
      recordObservation({ event: 'session_started', recognitionAvailable: true });
    }
    const generation = stats.generation + 1;
    stats.generation = generation;
    return () => {
      queueMicrotask(() => {
        if (stats.generation !== generation || stats.outcomeSent) {
          return;
        }
        if (busyRef.current) {
          stats.outcomePending = true;
          return;
        }
        publishSessionOutcome();
      });
    };
  }, [recognitionAvailable]);

  useEffect(() => {
    if (!onTryRestorePreview || !recognitionAvailable) {
      return;
    }
    let active = true;
    void (async () => {
      const restored = await onTryRestorePreview();
      if (!active || restored === null) {
        return;
      }
      if (!restored.ok) {
        setErrorCode(restored.code);
        return;
      }
      setActiveHandle(restored.value.handle);
      setPreviewUri(restored.value.previewUri);
      statsRef.current.captureSource = 'camera';
      setPhase('preview');
      setErrorCode(null);
    })();
    return () => {
      active = false;
    };
  }, [onTryRestorePreview, recognitionAvailable]);

  async function discardActiveHandle(): Promise<void> {
    if (!activeHandle) {
      return;
    }
    const handle = activeHandle;
    setActiveHandle(null);
    await onDiscardMedicineBoxImage(handle);
  }

  async function closeSession(): Promise<void> {
    if (busy) {
      return;
    }
    invalidatePendingCimaSearches();
    await discardActiveHandle();
    onClose();
  }

  function sessionAttemptsExceeded(): boolean {
    return statsRef.current.attemptCount >= MEDICINE_BOX_OCR_MAX_SESSION_ATTEMPTS;
  }

  async function capture(source: MedicineBoxCaptureSource): Promise<void> {
    if (sessionAttemptsExceeded()) {
      setErrorCode('scan.attempts_exceeded');
      return;
    }
    setBusy(true);
    busyRef.current = true;
    setErrorCode(null);
    try {
      await discardActiveHandle();
      const result = await onCaptureMedicineBoxImage(source);
      if ('cancelled' in result) {
        return;
      }
      if (!('ok' in result) || !result.ok) {
        if ('ok' in result) {
          noteAttemptFailed(result.code);
          setErrorCode(result.code);
          if (result.code === 'consent.required') {
            setPhase('intro');
          }
        }
        return;
      }

      statsRef.current.captureSource = source;
      setActiveHandle(result.value.handle);
      setPreviewUri(result.value.previewUri);
      setPhase('preview');
    } finally {
      setBusy(false);
      releaseBusy();
    }
  }

  async function retakeOrCancel(toPhase: MedicineBoxScanPhase): Promise<void> {
    setBusy(true);
    busyRef.current = true;
    invalidatePendingCimaSearches();
    statsRef.current.captureSource = null;
    try {
      await discardActiveHandle();
      setPreviewUri(null);
      setErrorCode(null);
      setPhase(toPhase);
    } finally {
      setBusy(false);
      releaseBusy();
    }
  }

  async function confirmPreview(): Promise<void> {
    if (!activeHandle) {
      return;
    }
    if (sessionAttemptsExceeded()) {
      setErrorCode('scan.attempts_exceeded');
      return;
    }
    setBusy(true);
    busyRef.current = true;
    setErrorCode(null);
    setPhase('processing');
    const handle = activeHandle;
    const captureSource = statsRef.current.captureSource ?? 'camera';
    try {
      const result = await onRecognizeMedicineBox(handle);
      setActiveHandle(null);

      if (!result.ok) {
        noteAttemptFailed(
          result.code,
          result.recognitionMetrics,
          captureSource,
          result.evaluationImagePrepared,
        );
        setPreviewUri(null);
        setPhase('intro');
        setErrorCode(result.code);
        return;
      }

      noteAttemptSucceeded(
        result.value.label,
        captureSource,
        result.value.recognitionMetrics,
        result.value.evaluationImagePrepared,
      );
      setLabel(result.value.label);
      setNationalCodeResolutionRequired(result.value.nationalCodeResolutionRequired);
      setNationalCodeConflict(result.value.nationalCodeConflict);
      setNationalCodeAmbiguous(
        result.value.barcodeNationalCodeCandidates.length > 1 && !result.value.barcodeNationalCode,
      );
      setOcrNationalCodeHint(result.value.ocrNationalCode);
      setBarcodeNationalCodeHint(result.value.barcodeNationalCode);
      setBarcodeNationalCodeCandidates(result.value.barcodeNationalCodeCandidates);
      setBarcodeScanDiag(result.value.barcodeScanDiag);
      const reviewState = initReviewStateFromLabel(result.value.label);
      reviewStateRef.current = reviewState;
      setReviewFields(reviewState.fields);
      setPreviewUri(null);
      setPhase('review');
    } finally {
      setBusy(false);
      releaseBusy();
    }
  }

  function currentLabel(): MedicineBoxLabel {
    return medicineBoxLabelFromFields({
      ...reviewFields,
      lines: label?.lines ?? [],
    });
  }

  function invalidatePendingCimaSearches(): void {
    cimaSearchGenerationRef.current += 1;
    setCimaLoading(false);
  }

  function submitManualRegister(): void {
    const draft = productDraftFromMedicineBoxLabel(currentLabel(), {
      nationalCodeResolutionRequired,
    });
    void discardActiveHandle();
    onManualRegister(draft);
  }

  async function searchCima(page: number, replace: boolean): Promise<void> {
    if (nationalCodeResolutionRequired) {
      setErrorCode('scan.national_code_unresolved');
      return;
    }
    const searchGeneration = replace ? cimaSearchGenerationRef.current + 1 : cimaSearchGenerationRef.current;
    if (replace) {
      cimaSearchGenerationRef.current = searchGeneration;
    }
    setCimaLoading(true);
    setErrorCode(null);
    if (replace) {
      setPhase('cima-results');
      setCimaResults([]);
    }

    const labelForSearch = currentLabel();
    const result = await onFindCimaMedicinesForLabel(labelForSearch, page);
    setCimaLoading(false);

    if (searchGeneration !== cimaSearchGenerationRef.current) {
      return;
    }

    if (!result.ok) {
      setErrorCode(result.code);
      if (replace) {
        setPhase('review');
      }
      return;
    }

    if (replace && page === 1) {
      const nextReviewState = applyCimaEnrichmentToReviewState(
        reviewStateRef.current,
        labelForSearch,
        result.value,
      );
      reviewStateRef.current = nextReviewState;
      setReviewFields(nextReviewState.fields);
      setLabel(
        medicineBoxLabelFromFields({
          ...nextReviewState.fields,
          lines: label?.lines ?? [],
        }),
      );
    }

    setCimaPage(result.value.page);
    setCimaTotalRows(result.value.totalRows);
    setCimaResults((current) =>
      replace ? result.value.items : [...current, ...result.value.items],
    );
    setPhase('cima-results');
  }

  return (
    <MedicineBoxScanFlow
      phase={phase}
      recognitionAvailable={recognitionAvailable}
      previewUri={previewUri}
      label={label}
      reviewFields={reviewFields}
      errorCode={errorCode}
      cimaLoading={cimaLoading}
      cimaResults={cimaResults}
      cimaHasMore={cimaResults.length < cimaTotalRows}
      busy={busy}
      onClose={() => void closeSession()}
      onOpenPrivacyInfo={onOpenPrivacyInfo}
      onCaptureCamera={() => void capture('camera')}
      onCaptureGallery={() => void capture('gallery')}
      onRetake={() => void retakeOrCancel('intro')}
      onCancelCapture={() => void retakeOrCancel(recognitionAvailable ? 'intro' : 'unavailable')}
      onConfirmPreview={() => void confirmPreview()}
      nationalCodeResolutionRequired={nationalCodeResolutionRequired}
      nationalCodeConflict={nationalCodeConflict}
      nationalCodeAmbiguous={nationalCodeAmbiguous}
      ocrNationalCode={ocrNationalCodeHint}
      barcodeNationalCode={barcodeNationalCodeHint}
      barcodeNationalCodeCandidates={barcodeNationalCodeCandidates}
      barcodeScanDiag={barcodeScanDiag}
      onReviewFieldChange={(field, value) => {
        const nextState = setReviewField(reviewStateRef.current, field, value);
        reviewStateRef.current = nextState;
        setReviewFields(nextState.fields);
      }}
      onConfirmNationalCodeCandidate={(code) => {
        setErrorCode(null);
        setNationalCodeResolutionRequired(false);
        setNationalCodeConflict(false);
        setNationalCodeAmbiguous(false);
        const nextState = setReviewField(reviewStateRef.current, 'nationalCode', code);
        reviewStateRef.current = nextState;
        setReviewFields(nextState.fields);
      }}
      onSearchCima={() => void searchCima(1, true)}
      onManualRegister={submitManualRegister}
      onBackToReview={() => {
        invalidatePendingCimaSearches();
        setErrorCode(null);
        setPhase('review');
      }}
      onSelectCimaResult={(nregistro) => {
        void discardActiveHandle();
        onSelectCimaNregistro(nregistro);
      }}
      onLoadMoreCima={() => void searchCima(cimaPage + 1, false)}
    />
  );
}