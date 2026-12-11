import type { CimaMedicineSummary } from '../../application/cima/preview-cima-product-draft.js';
import type { MedicineBoxLabel } from '../../application/scan/medicine-box-label-view.js';
import {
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
  onClose: () => void;
  onOpenPrivacyInfo: () => void;
  onCaptureCamera: () => void;
  onCaptureGallery: () => void;
  onRetake: () => void;
  onCancelCapture: () => void;
  onConfirmPreview: () => void;
  onReviewFieldChange: (field: keyof MedicineBoxReviewFields, value: string) => void;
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
  onClose,
  onOpenPrivacyInfo,
  onCaptureCamera,
  onCaptureGallery,
  onRetake,
  onCancelCapture,
  onConfirmPreview,
  onReviewFieldChange,
  onSearchCima,
  onManualRegister,
  onBackToReview,
  onSelectCimaResult,
  onLoadMoreCima,
}: MedicineBoxScanFlowProps) {
  const showUnavailable = phase === 'unavailable' || (!recognitionAvailable && phase === 'intro');

  return (
    <dialog className="modal modal-open" aria-labelledby="medicine-box-scan-title">
      <div className="modal-box max-h-[90dvh] max-w-md overflow-y-auto p-4">
        <header className="flex items-start justify-between gap-2">
          <h2 id="medicine-box-scan-title" className="text-lg font-bold text-primary">
            {SCAN_FLOW_TITLE}
          </h2>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            disabled={busy}
            onClick={onClose}
          >
            {SCAN_CLOSE_LABEL}
          </button>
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
          <section className="mt-4 space-y-3" aria-labelledby="scan-review-heading">
            <h3 id="scan-review-heading" className="font-semibold text-base-content">
              {SCAN_REVIEW_TITLE}
            </h3>
            {label.lines.length > 0 ? (
              <div className="rounded-box border border-base-300 bg-base-200/60 p-3">
                <p className="text-xs font-medium text-base-content/70">{SCAN_REVIEW_LINES_LABEL}</p>
                <ul className="mt-1 space-y-1 text-sm text-base-content/90">
                  {label.lines.map((line) => (
                    <li key={line}>{line}</li>
                  ))}
                </ul>
              </div>
            ) : null}
            <label className="form-control w-full">
              <span className="label-text">{SCAN_FIELD_COMMERCIAL}</span>
              <input
                className="input input-bordered w-full"
                value={reviewFields.commercialName}
                onChange={(event) => onReviewFieldChange('commercialName', event.target.value)}
              />
            </label>
            <label className="form-control w-full">
              <span className="label-text">{SCAN_FIELD_ACTIVE_INGREDIENT}</span>
              <input
                className="input input-bordered w-full"
                value={reviewFields.activeIngredient}
                onChange={(event) => onReviewFieldChange('activeIngredient', event.target.value)}
              />
            </label>
            <label className="form-control w-full">
              <span className="label-text">{SCAN_FIELD_CONCENTRATION}</span>
              <input
                className="input input-bordered w-full"
                value={reviewFields.concentration}
                onChange={(event) => onReviewFieldChange('concentration', event.target.value)}
              />
            </label>
            <label className="form-control w-full">
              <span className="label-text">{SCAN_FIELD_PRESENTATION}</span>
              <input
                className="input input-bordered w-full"
                value={reviewFields.presentation}
                onChange={(event) => onReviewFieldChange('presentation', event.target.value)}
              />
            </label>
            <label className="form-control w-full">
              <span className="label-text">{SCAN_FIELD_NATIONAL_CODE}</span>
              <input
                className="input input-bordered w-full"
                inputMode="numeric"
                value={reviewFields.nationalCode}
                onChange={(event) => onReviewFieldChange('nationalCode', event.target.value)}
              />
            </label>
            <div className="flex flex-col gap-2 pt-1">
              <button
                type="button"
                className="btn btn-primary w-full"
                disabled={busy || cimaLoading}
                onClick={onSearchCima}
              >
                {SCAN_SEARCH_CIMA_LABEL}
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