import type { CimaMedicineSummary } from '../../application/cima/preview-cima-product-draft.js';
import { PanelCloseButton } from '../ui/PanelCloseButton.js';
import type { MedicineBoxLabel } from '../../application/scan/medicine-box-label-view.js';
import {
  SCAN_BARCODE_CN_AMBIGUOUS_NOTICE,
  SCAN_BARCODE_CN_CONFLICT_NOTICE,
  SCAN_USE_BARCODE_NATIONAL_CODE_LABEL,
  SCAN_USE_OCR_NATIONAL_CODE_LABEL,
  SCAN_BACK_TO_REVIEW_LABEL,
  SCAN_CAMERA_LABEL,
  SCAN_CANCEL_CAPTURE_LABEL,
  SCAN_CIMA_RESULTS_HINT,
  SCAN_CIMA_RESULTS_TITLE,
  SCAN_CIMA_SEARCHING_LABEL,
  SCAN_CLOSE_LABEL,
  SCAN_CONFIRM_PREVIEW_LABEL,
  SCAN_FIELD_ACTIVE_INGREDIENT,
  SCAN_FIELD_COMMERCIAL,
  SCAN_FIELD_CONCENTRATION,
  SCAN_FIELD_NATIONAL_CODE,
  SCAN_FIELD_PRESENTATION,
  SCAN_FLOW_TITLE,
  SCAN_GALLERY_LABEL,
  SCAN_INTRO_LIMITATIONS,
  SCAN_INTRO_LOCAL_PROCESSING,
  SCAN_INTRO_PURPOSE,
  SCAN_LOAD_MORE_CIMA_LABEL,
  SCAN_MANUAL_REGISTER_LABEL,
  SCAN_PREVIEW_TITLE,
  SCAN_PRIVACY_LINK_LABEL,
  SCAN_PROCESSING_LABEL,
  SCAN_RETAKE_LABEL,
  SCAN_REVIEW_LINES_LABEL,
  SCAN_REVIEW_TITLE,
  SCAN_SEARCH_CIMA_LABEL,
  SCAN_UNAVAILABLE_NOTICE,
} from './scan-content.js';
import type { MedicineBoxBarcodeScanDiag } from '../../domain/scan/medicine-box-barcode-scan-diag.js';
import { BarcodeScanDiagPanel } from './BarcodeScanDiagPanel.js';
import { scanMessageForCode } from './scan-messages.js';

export type MedicineBoxScanPhase =
  | 'intro'
  | 'unavailable'
  | 'preview'
  | 'processing'
  | 'review'
  | 'cima-results';

export type MedicineBoxReviewFields = Readonly<{
  commercialName: string;
  activeIngredient: string;
  concentration: string;
  presentation: string;
  nationalCode: string;
}>;

export type MedicineBoxScanFlowProps = Readonly<{
  phase: MedicineBoxScanPhase;
  recognitionAvailable: boolean;
  previewUri: string | null;
  label: MedicineBoxLabel | null;
  reviewFields: MedicineBoxReviewFields;
  errorCode: string | null;
  cimaLoading: boolean;
  cimaResults: readonly CimaMedicineSummary[];
  cimaHasMore: boolean;
  busy: boolean;
  nationalCodeResolutionRequired: boolean;
  nationalCodeConflict: boolean;
  nationalCodeAmbiguous: boolean;
  ocrNationalCode: string | null;
  barcodeNationalCode: string | null;
  barcodeNationalCodeCandidates: readonly string[];
  barcodeScanDiag: MedicineBoxBarcodeScanDiag | null;
  onClose: () => void;
  onOpenPrivacyInfo: () => void;
  onCaptureCamera: () => void;
  onCaptureGallery: () => void;
  onRetake: () => void;
  onCancelCapture: () => void;
  onConfirmPreview: () => void;
  onReviewFieldChange: (field: keyof MedicineBoxReviewFields, value: string) => void;
  onConfirmNationalCodeCandidate: (code: string) => void;
  onSearchCima: () => void;
  onManualRegister: () => void;
  onBackToReview: () => void;
  onSelectCimaResult: (nregistro: string) => void;
  onLoadMoreCima: () => void;
}>;

export function MedicineBoxScanFlow({
  phase,
  recognitionAvailable,
  previewUri,
  label,
  reviewFields,
  errorCode,
  cimaLoading,
  cimaResults,
  cimaHasMore,
  busy,
  nationalCodeResolutionRequired,
  nationalCodeAmbiguous,
  ocrNationalCode,
  barcodeNationalCode,
  barcodeNationalCodeCandidates,
  barcodeScanDiag,
  onClose,
  onOpenPrivacyInfo,
  onCaptureCamera,
  onCaptureGallery,
  onRetake,
  onCancelCapture,
  onConfirmPreview,
  onReviewFieldChange,
  onConfirmNationalCodeCandidate,
  onSearchCima,
  onManualRegister,
  onBackToReview,
  onSelectCimaResult,
  onLoadMoreCima,
}: MedicineBoxScanFlowProps) {
  const showUnavailable = phase === 'unavailable' || (!recognitionAvailable && phase === 'intro');
  const nationalCodeMissing = !reviewFields.nationalCode.trim();
  const hasReadLines = (label?.lines.length ?? 0) > 0;
  const preferLinesFirst = nationalCodeMissing && hasReadLines;
  const cimaBlockedByNationalCode = nationalCodeResolutionRequired;

  return (
    <dialog className="modal modal-open" aria-labelledby="medicine-box-scan-title">
      <div className="modal-box max-h-[90dvh] max-w-md overflow-y-auto bg-base-100 p-5 shadow-none">
        <header className="mb-4 flex items-center gap-2">
          <PanelCloseButton label={SCAN_CLOSE_LABEL} onClick={onClose} disabled={busy} />
          <h2 id="medicine-box-scan-title" className="pauta-text-name text-base-content">
            {SCAN_FLOW_TITLE}
          </h2>
        </header>

        {errorCode ? (
          <p className="mt-3 text-sm text-error" role="alert">
            {scanMessageForCode(errorCode)}
          </p>
        ) : null}

        {showUnavailable ? (
          <section className="mt-4 space-y-4" aria-labelledby="scan-unavailable-heading">
            <h3 id="scan-unavailable-heading" className="sr-only">
              Limitación del escaneo
            </h3>
            <p className="text-sm text-base-content/80">{SCAN_UNAVAILABLE_NOTICE}</p>
            <button type="button" className="btn btn-primary w-full" onClick={onManualRegister}>
              {SCAN_MANUAL_REGISTER_LABEL}
            </button>
          </section>
        ) : null}

        {recognitionAvailable && phase === 'intro' ? (
          <section className="mt-4 space-y-4" aria-labelledby="scan-intro-heading">
            <h3 id="scan-intro-heading" className="sr-only">
              Antes de capturar
            </h3>
            <p className="text-sm text-base-content">{SCAN_INTRO_PURPOSE}</p>
            <p className="text-sm text-base-content/80">{SCAN_INTRO_LOCAL_PROCESSING}</p>
            <p className="text-sm text-base-content/80">{SCAN_INTRO_LIMITATIONS}</p>
            <button type="button" className="btn btn-link px-0 text-left" onClick={onOpenPrivacyInfo}>
              {SCAN_PRIVACY_LINK_LABEL}
            </button>
            <div className="flex flex-col gap-2">
              <button
                type="button"
                className="btn btn-primary w-full"
                disabled={busy}
                onClick={onCaptureCamera}
              >
                {SCAN_CAMERA_LABEL}
              </button>
              <button
                type="button"
                className="btn btn-outline btn-secondary w-full"
                disabled={busy}
                onClick={onCaptureGallery}
              >
                {SCAN_GALLERY_LABEL}
              </button>
              <button
                type="button"
                className="btn btn-outline btn-secondary w-full"
                disabled={busy}
                onClick={onManualRegister}
              >
                {SCAN_MANUAL_REGISTER_LABEL}
              </button>
            </div>
          </section>
        ) : null}

        {phase === 'preview' && previewUri ? (
          <section className="mt-4 space-y-4" aria-labelledby="scan-preview-heading">
            <h3 id="scan-preview-heading" className="font-semibold text-base-content">
              {SCAN_PREVIEW_TITLE}
            </h3>
            <img
              src={previewUri}
              alt=""
              className="max-h-64 w-full rounded-box border border-base-300 object-contain"
            />
            <div className="flex flex-col gap-2 sm:flex-row">
              <button
                type="button"
                className="btn btn-primary flex-1"
                disabled={busy}
                onClick={onConfirmPreview}
              >
                {SCAN_CONFIRM_PREVIEW_LABEL}
              </button>
              <button
                type="button"
                className="btn btn-outline btn-secondary flex-1"
                disabled={busy}
                onClick={onRetake}
              >
                {SCAN_RETAKE_LABEL}
              </button>
              <button
                type="button"
                className="btn btn-outline btn-secondary flex-1"
                disabled={busy}
                onClick={onCancelCapture}
              >
                {SCAN_CANCEL_CAPTURE_LABEL}
              </button>
            </div>
          </section>
        ) : null}

        {phase === 'processing' ? (
          <p className="mt-6 text-sm text-base-content/80" aria-live="polite" aria-busy="true">
            {SCAN_PROCESSING_LABEL}
          </p>
        ) : null}

        {phase === 'review' && label ? (
          <section className="pauta-stack-4" aria-labelledby="scan-review-heading">
            <h3 id="scan-review-heading" className="sr-only">
              {SCAN_REVIEW_TITLE}
            </h3>

            <BarcodeScanDiagPanel diag={barcodeScanDiag} />

            {nationalCodeResolutionRequired ? (
              <div role="alert" className="alert alert-warning text-sm">
                <p>
                  {nationalCodeAmbiguous
                    ? SCAN_BARCODE_CN_AMBIGUOUS_NOTICE
                    : SCAN_BARCODE_CN_CONFLICT_NOTICE}
                </p>
                <div className="mt-2 flex flex-col gap-2">
                  {ocrNationalCode ? (
                    <button
                      type="button"
                      className="btn btn-outline btn-sm w-full"
                      disabled={busy}
                      onClick={() => onConfirmNationalCodeCandidate(ocrNationalCode)}
                    >
                      {SCAN_USE_OCR_NATIONAL_CODE_LABEL}: {ocrNationalCode}
                    </button>
                  ) : null}
                  {barcodeNationalCode ? (
                    <button
                      type="button"
                      className="btn btn-outline btn-sm w-full"
                      disabled={busy}
                      onClick={() => onConfirmNationalCodeCandidate(barcodeNationalCode)}
                    >
                      {SCAN_USE_BARCODE_NATIONAL_CODE_LABEL}: {barcodeNationalCode}
                    </button>
                  ) : null}
                  {!barcodeNationalCode && barcodeNationalCodeCandidates.length > 0
                    ? barcodeNationalCodeCandidates.map((candidate) => (
                        <button
                          key={candidate}
                          type="button"
                          className="btn btn-outline btn-sm w-full"
                          disabled={busy}
                          onClick={() => onConfirmNationalCodeCandidate(candidate)}
                        >
                          {SCAN_USE_BARCODE_NATIONAL_CODE_LABEL}: {candidate}
                        </button>
                      ))
                    : null}
                </div>
              </div>
            ) : null}

            {preferLinesFirst && label.lines.length > 0 ? (
              <ReadLinesBlock label={SCAN_REVIEW_LINES_LABEL} lines={label.lines} defaultOpen />
            ) : null}

            {!preferLinesFirst ? (
              <>
                <NationalCodeField
                  value={reviewFields.nationalCode}
                  onChange={(value) => onReviewFieldChange('nationalCode', value)}
                />
                <button
                  type="button"
                  className="pauta-btn-primary w-full"
                  disabled={busy || cimaLoading || cimaBlockedByNationalCode}
                  onClick={onSearchCima}
                >
                  {SCAN_SEARCH_CIMA_LABEL}
                </button>
              </>
            ) : (
              <NationalCodeField
                value={reviewFields.nationalCode}
                onChange={(value) => onReviewFieldChange('nationalCode', value)}
              />
            )}

            <OtherReviewFields
              reviewFields={reviewFields}
              onReviewFieldChange={onReviewFieldChange}
            />

            {!preferLinesFirst && label.lines.length > 0 ? (
              <ReadLinesBlock label={SCAN_REVIEW_LINES_LABEL} lines={label.lines} />
            ) : null}

            {preferLinesFirst ? (
              <button
                type="button"
                className="pauta-btn-primary w-full"
                disabled={busy || cimaLoading || cimaBlockedByNationalCode}
                onClick={onSearchCima}
              >
                {SCAN_SEARCH_CIMA_LABEL}
              </button>
            ) : null}

            <button
              type="button"
              className="pauta-btn-secondary w-full"
              disabled={busy}
              onClick={onManualRegister}
            >
              {SCAN_MANUAL_REGISTER_LABEL}
            </button>
          </section>
        ) : null}

        {phase === 'cima-results' ? (
          <section className="mt-4 space-y-3" aria-labelledby="scan-cima-results-heading">
            <h3 id="scan-cima-results-heading" className="font-semibold text-base-content">
              {SCAN_CIMA_RESULTS_TITLE}
            </h3>
            <p className="text-sm text-base-content/80">{SCAN_CIMA_RESULTS_HINT}</p>
            {cimaLoading ? (
              <p className="text-sm text-base-content/80" aria-live="polite">
                {SCAN_CIMA_SEARCHING_LABEL}
              </p>
            ) : null}
            <ul className="space-y-2">
              {cimaResults.map((item) => (
                <li key={item.nregistro}>
                  <button
                    type="button"
                    className="card w-full border border-base-300 bg-base-100 text-left shadow-sm transition hover:border-primary/40"
                    disabled={busy}
                    onClick={() => onSelectCimaResult(item.nregistro)}
                  >
                    <div className="card-body space-y-1 p-3">
                      <p className="font-semibold text-base-content">{item.commercialName}</p>
                      {item.dose?.trim() ? (
                        <p className="text-sm text-base-content/80">{item.dose.trim()}</p>
                      ) : null}
                    </div>
                  </button>
                </li>
              ))}
            </ul>
            {cimaHasMore ? (
              <button
                type="button"
                className="btn btn-outline btn-secondary w-full"
                disabled={cimaLoading || busy}
                onClick={onLoadMoreCima}
              >
                {SCAN_LOAD_MORE_CIMA_LABEL}
              </button>
            ) : null}
            <button
              type="button"
              className="btn btn-outline btn-secondary w-full"
              disabled={busy}
              onClick={onBackToReview}
            >
              {SCAN_BACK_TO_REVIEW_LABEL}
            </button>
            <button
              type="button"
              className="btn btn-outline btn-secondary w-full"
              disabled={busy}
              onClick={onManualRegister}
            >
              {SCAN_MANUAL_REGISTER_LABEL}
            </button>
          </section>
        ) : null}
      </div>
      <form method="dialog" className="modal-backdrop">
        <button type="button" aria-label="Cerrar escaneo" disabled={busy} onClick={onClose} />
      </form>
    </dialog>
  );
}

type NationalCodeFieldProps = {
  value: string;
  onChange: (value: string) => void;
};

function NationalCodeField({ value, onChange }: NationalCodeFieldProps) {
  return (
    <label className="pauta-field">
      <span className="pauta-field-label">{SCAN_FIELD_NATIONAL_CODE}</span>
      <input
        className="pauta-input pauta-text-hero min-h-[3.25rem] border-0 border-b border-base-content/15 bg-transparent px-0 shadow-none focus:outline-none"
        inputMode="numeric"
        value={value}
        onChange={(event) => onChange(event.target.value)}
      />
    </label>
  );
}

type OtherReviewFieldsProps = {
  reviewFields: MedicineBoxReviewFields;
  onReviewFieldChange: (field: keyof MedicineBoxReviewFields, value: string) => void;
};

function OtherReviewFields({ reviewFields, onReviewFieldChange }: OtherReviewFieldsProps) {
  return (
    <div className="pauta-stack-4">
      <label className="pauta-field">
        <span className="pauta-field-label">{SCAN_FIELD_COMMERCIAL}</span>
        <input
          className="pauta-input"
          value={reviewFields.commercialName}
          onChange={(event) => onReviewFieldChange('commercialName', event.target.value)}
        />
      </label>
      <label className="pauta-field">
        <span className="pauta-field-label">{SCAN_FIELD_ACTIVE_INGREDIENT}</span>
        <input
          className="pauta-input"
          value={reviewFields.activeIngredient}
          onChange={(event) => onReviewFieldChange('activeIngredient', event.target.value)}
        />
      </label>
      <label className="pauta-field">
        <span className="pauta-field-label">{SCAN_FIELD_CONCENTRATION}</span>
        <input
          className="pauta-input"
          value={reviewFields.concentration}
          onChange={(event) => onReviewFieldChange('concentration', event.target.value)}
        />
      </label>
      <label className="pauta-field">
        <span className="pauta-field-label">{SCAN_FIELD_PRESENTATION}</span>
        <input
          className="pauta-input"
          value={reviewFields.presentation}
          onChange={(event) => onReviewFieldChange('presentation', event.target.value)}
        />
      </label>
    </div>
  );
}

type ReadLinesBlockProps = {
  label: string;
  lines: readonly string[];
  defaultOpen?: boolean;
};

function ReadLinesBlock({ label, lines, defaultOpen = false }: ReadLinesBlockProps) {
  if (defaultOpen) {
    return (
      <div className="pauta-stack-2">
        <p className="pauta-text-support">{label}</p>
        <ul className="space-y-1 pauta-text-support text-base-content/90">
          {lines.map((line) => (
            <li key={line} className="wrap-anywhere">
              {line}
            </li>
          ))}
        </ul>
      </div>
    );
  }

  return (
    <details className="pauta-stack-2">
      <summary className="cursor-pointer pauta-text-support">{label}</summary>
      <ul className="mt-2 space-y-1 pauta-text-support text-base-content/90">
        {lines.map((line) => (
          <li key={line} className="wrap-anywhere">
            {line}
          </li>
        ))}
      </ul>
    </details>
  );
}