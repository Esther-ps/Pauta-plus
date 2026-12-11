import { useEffect, useState } from 'react';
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
  onRecognizeMedicineBox: (
    handle: MedicineBoxImageHandle,
  ) => Promise<Result<MedicineBoxLabel>>;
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

export function MedicineBoxScanSession({
  recognitionAvailable,
  onClose,
  onOpenPrivacyInfo,
  onManualRegister,
  onSelectCimaNregistro,
  onCaptureMedicineBoxImage,
  onRecognizeMedicineBox,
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
  const [reviewFields, setReviewFields] = useState<MedicineBoxReviewFields>(reviewFieldsFromLabel(null));
  const [cimaLoading, setCimaLoading] = useState(false);
  const [cimaResults, setCimaResults] = useState<CimaMedicineSummaryPage['items']>([]);
  const [cimaPage, setCimaPage] = useState(1);
  const [cimaTotalRows, setCimaTotalRows] = useState(0);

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
    await discardActiveHandle();
    onClose();
  }

  async function capture(source: MedicineBoxCaptureSource): Promise<void> {
    setBusy(true);
    setErrorCode(null);
    await discardActiveHandle();
    const result = await onCaptureMedicineBoxImage(source);
    setBusy(false);

    if ('cancelled' in result) {
      return;
    }
    if (!('ok' in result) || !result.ok) {
      if ('ok' in result) {
        setErrorCode(result.code);
        if (result.code === 'consent.required') {
          setPhase('intro');
        }
      }
      return;
    }

    setActiveHandle(result.value.handle);
    setPreviewUri(result.value.previewUri);
    setPhase('preview');
  }

  async function retakeOrCancel(toPhase: MedicineBoxScanPhase): Promise<void> {
    setBusy(true);
    await discardActiveHandle();
    setPreviewUri(null);
    setBusy(false);
    setErrorCode(null);
    setPhase(toPhase);
  }

  async function confirmPreview(): Promise<void> {
    if (!activeHandle) {
      return;
    }
    setBusy(true);
    setErrorCode(null);
    setPhase('processing');
    const handle = activeHandle;
    const result = await onRecognizeMedicineBox(handle);
    setActiveHandle(null);
    setBusy(false);

    if (!result.ok) {
      setPreviewUri(null);
      setPhase('intro');
      setErrorCode(result.code);
      return;
    }

    setLabel(result.value);
    setReviewFields(reviewFieldsFromLabel(result.value));
    setPreviewUri(null);
    setPhase('review');
  }

  function currentLabel(): MedicineBoxLabel {
    return medicineBoxLabelFromFields({
      ...reviewFields,
      lines: label?.lines ?? [],
    });
  }

  function submitManualRegister(): void {
    const draft = productDraftFromMedicineBoxLabel(currentLabel());
    void discardActiveHandle();
    onManualRegister(draft);
  }

  async function searchCima(page: number, replace: boolean): Promise<void> {
    setCimaLoading(true);
    setErrorCode(null);
    if (replace) {
      setPhase('cima-results');
      setCimaResults([]);
    }

    const result = await onFindCimaMedicinesForLabel(currentLabel(), page);
    setCimaLoading(false);

    if (!result.ok) {
      setErrorCode(result.code);
      if (replace) {
        setPhase('review');
      }
      return;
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
      onReviewFieldChange={(field, value) =>
        setReviewFields((current) => ({ ...current, [field]: value }))
      }
      onSearchCima={() => void searchCima(1, true)}
      onManualRegister={submitManualRegister}
      onBackToReview={() => {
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