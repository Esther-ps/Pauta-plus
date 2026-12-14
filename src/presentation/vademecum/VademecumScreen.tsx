import { useEffect, useMemo, useState, type FormEvent } from 'react';
import type { MedicineBoxProductDraft } from '../../application/scan/medicine-box-label-view.js';
import { MedicineBoxScanSession } from '../scan/MedicineBoxScanSession.js';
import type { MedicineBoxScanScreenCallbacks } from '../scan/medicine-box-scan-screen-props.js';
import { useAppScreenStore } from '../navigation/app-screen-store.js';
import { SCAN_MEDICINE_LABEL } from '../scan/scan-content.js';
import type { Result } from '../../application/result.js';
import type { FindCimaMedicineCommand } from '../../application/cima/find-cima-medicine.js';
import type { FindCimaMedicinesCommand } from '../../application/cima/find-cima-medicines.js';
import type { RegisterProductFromCimaCommand } from '../../application/products/register-product-from-cima.js';
import type { ProductView } from '../../application/products/product-view.js';
import type {
  CimaMedicineDetail,
  CimaMedicineSummary,
  CimaMedicineSummaryPage,
  CimaSearchMode,
} from '../../application/cima/preview-cima-product-draft.js';
import {
  marketedCimaPresentations,
  previewCimaProductDraft,
} from '../../application/cima/preview-cima-product-draft.js';
import {
  ADD_SUCCESS_LABEL,
  BACK_HOME_LABEL,
  CONFIRM_ADD_NOTICE,
  CONFIRM_ADD_TITLE,
  CONFIRM_CANCEL_LABEL,
  CONFIRM_SAVE_LABEL,
  FIELD_CONCENTRATION,
  FIELD_NAME,
  FIELD_NOTES,
  FIELD_PRESENTATION,
  LOAD_MORE_LABEL,
  OFFLINE_NOTICE,
  PRESENTATION_CHOICE_LABEL,
  SEARCH_ACTION_LABEL,
  SEARCH_FIELD_LABEL,
  SEARCH_MODE_ACTIVE_INGREDIENT_LABEL,
  SEARCH_MODE_COMMERCIAL_LABEL,
  SEARCH_MODE_NATIONAL_CODE_LABEL,
  VADEMECUM_TITLE,
} from './vademecum-content.js';
import { vademecumMessageForCode } from './vademecum-messages.js';
import { useVademecumUiStore } from './vademecum-ui-store.js';
import { VademecumDetailPanel } from './VademecumDetailPanel.js';
import { VademecumSearchFeedback } from './VademecumSearchFeedback.js';

export type VademecumScreenProps = {
  onBack?: () => void;
  onFindCimaMedicines: (command: FindCimaMedicinesCommand) => Promise<Result<CimaMedicineSummaryPage>>;
  onFindCimaMedicine: (command: FindCimaMedicineCommand) => Promise<Result<CimaMedicineDetail>>;
  onRegisterProductFromCima: (command: RegisterProductFromCimaCommand) => Promise<Result<ProductView>>;
  scan: MedicineBoxScanScreenCallbacks;
  onOpenProductsWithDraft: (draft: MedicineBoxProductDraft) => void;
};

type ViewPhase = 'search' | 'detail';

const SEARCH_MODES: { value: CimaSearchMode; label: string }[] = [
  { value: 'commercial_name', label: SEARCH_MODE_COMMERCIAL_LABEL },
  { value: 'active_ingredient', label: SEARCH_MODE_ACTIVE_INGREDIENT_LABEL },
  { value: 'national_code', label: SEARCH_MODE_NATIONAL_CODE_LABEL },
];

export function VademecumScreen({
  onBack,
  onFindCimaMedicines,
  onFindCimaMedicine,
  onRegisterProductFromCima,
  scan,
  onOpenProductsWithDraft,
}: VademecumScreenProps) {
  const [phase, setPhase] = useState<ViewPhase>('search');
  const [mode, setMode] = useState<CimaSearchMode>('commercial_name');
  const [queryText, setQueryText] = useState('');
  const [searchLoading, setSearchLoading] = useState(false);
  const [searchErrorCode, setSearchErrorCode] = useState<string | null>(null);
  const [results, setResults] = useState<CimaMedicineSummary[]>([]);
  const [searchPage, setSearchPage] = useState(1);
  const [totalRows, setTotalRows] = useState(0);
  const [searchAttempted, setSearchAttempted] = useState(false);

  const [detail, setDetail] = useState<CimaMedicineDetail | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailErrorCode, setDetailErrorCode] = useState<string | null>(null);

  const [confirmOpen, setConfirmOpen] = useState(false);
  const [confirmErrorCode, setConfirmErrorCode] = useState<string | null>(null);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [presentationCode, setPresentationCode] = useState('');
  const [confirmName, setConfirmName] = useState('');
  const [confirmPresentation, setConfirmPresentation] = useState('');
  const [confirmConcentration, setConfirmConcentration] = useState('');
  const [confirmNotes, setConfirmNotes] = useState('');
  const [scanOpen, setScanOpen] = useState(false);
  const takePendingVademecumNregistro = useAppScreenStore((state) => state.takePendingVademecumNregistro);

  const operationInFlight = useVademecumUiStore((state) => state.operationInFlight);
  const beginOperation = useVademecumUiStore((state) => state.beginOperation);
  const endOperation = useVademecumUiStore((state) => state.endOperation);

  const marketed = useMemo(
    () => (detail ? marketedCimaPresentations(detail) : []),
    [detail],
  );

  useEffect(() => {
    const nregistro = takePendingVademecumNregistro();
    if (!nregistro) {
      return;
    }
    void openDetail({ nregistro, commercialName: '', dose: null, presentationHint: null });
  }, [takePendingVademecumNregistro]);

  function applyConfirmPreview(medicine: CimaMedicineDetail, nationalCode: string): void {
    const preview = previewCimaProductDraft(medicine, nationalCode || undefined);
    setConfirmName(preview.name);
    setConfirmPresentation(preview.presentation);
    setConfirmConcentration(preview.concentration ?? '');
    setConfirmNotes(preview.notes ?? '');
  }

  async function runSearch(page: number, replace: boolean): Promise<void> {
    setSearchLoading(true);
    setSearchErrorCode(null);
    if (replace) {
      setSearchAttempted(true);
      setSaveSuccess(false);
    }

    const result = await onFindCimaMedicines({ mode, text: queryText, page });
    setSearchLoading(false);

    if (!result.ok) {
      setSearchErrorCode(result.code);
      if (replace) {
        setResults([]);
        setTotalRows(0);
      }
      return;
    }

    setSearchPage(result.value.page);
    setTotalRows(result.value.totalRows);
    setResults((current) =>
      replace ? result.value.items : [...current, ...result.value.items],
    );
  }

  async function submitSearch(event: FormEvent): Promise<void> {
    event.preventDefault();
    setPhase('search');
    setDetail(null);
    setDetailErrorCode(null);
    await runSearch(1, true);
  }

  async function openDetail(item: CimaMedicineSummary): Promise<void> {
    setPhase('detail');
    setDetail(null);
    setDetailErrorCode(null);
    setDetailLoading(true);
    setSaveSuccess(false);
    setConfirmOpen(false);

    const result = await onFindCimaMedicine({ kind: 'nregistro', nregistro: item.nregistro });
    setDetailLoading(false);

    if (!result.ok) {
      setDetailErrorCode(result.code);
      return;
    }

    setDetail(result.value);
  }

  function backToResults(): void {
    setPhase('search');
    setDetail(null);
    setDetailErrorCode(null);
    setConfirmOpen(false);
    setConfirmErrorCode(null);
  }

  function openConfirm(): void {
    if (!detail) {
      return;
    }
    setConfirmErrorCode(null);
    setSaveSuccess(false);
    const marketedRows = marketedCimaPresentations(detail);
    const initialCode = marketedRows.length === 1 ? marketedRows[0].nationalCode : '';
    setPresentationCode(initialCode);
    applyConfirmPreview(detail, initialCode);
    setConfirmOpen(true);
  }

  async function submitConfirm(event: FormEvent): Promise<void> {
    event.preventDefault();
    if (!detail) {
      return;
    }

    const generation = beginOperation();
    if (generation === null) {
      return;
    }

    try {
      if (marketed.length > 1 && !presentationCode) {
        setConfirmErrorCode('product.presentation_missing');
        return;
      }

      const result = await onRegisterProductFromCima({
        nregistro: detail.nregistro,
        presentationNationalCode: presentationCode || undefined,
        name: confirmName,
        presentation: confirmPresentation,
        concentration: confirmConcentration.trim() ? confirmConcentration : null,
        notes: confirmNotes.trim() ? confirmNotes : null,
      });

      if (!result.ok) {
        setConfirmErrorCode(result.code);
        return;
      }

      setConfirmOpen(false);
      setSaveSuccess(true);
      setConfirmErrorCode(null);
    } finally {
      endOperation(generation);
    }
  }

  const hasMoreResults = results.length < totalRows;

  return (
    <main className="w-full min-h-0 bg-base-200 p-4 pb-4">
      <section className="mx-auto w-full max-w-md space-y-4" aria-labelledby="vademecum-title">
        <header className="flex items-center justify-between gap-2">
          <h1 id="vademecum-title" className="text-2xl font-bold text-primary">
            {VADEMECUM_TITLE}
          </h1>
          {onBack ? (
            <button type="button" className="btn btn-ghost btn-sm" onClick={onBack}>
              {BACK_HOME_LABEL}
            </button>
          ) : null}
        </header>

        <p className="text-sm text-base-content/80">{OFFLINE_NOTICE}</p>

        <button
          type="button"
          className="btn btn-outline btn-secondary w-full"
          disabled={operationInFlight}
          onClick={() => setScanOpen(true)}
        >
          {SCAN_MEDICINE_LABEL}
        </button>

        {saveSuccess ? (
          <div className="alert alert-success text-sm" role="status">
            <span>{ADD_SUCCESS_LABEL}</span>
          </div>
        ) : null}

        <form className="card bg-base-100 border border-base-300 shadow-sm" onSubmit={(event) => void submitSearch(event)}>
          <div className="card-body space-y-3 p-4">
            <label className="form-control w-full">
              <span className="label-text">Modo de búsqueda</span>
              <select
                className="select select-bordered w-full"
                value={mode}
                onChange={(event) => setMode(event.target.value as CimaSearchMode)}
              >
                {SEARCH_MODES.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </label>

            <label className="form-control w-full">
              <span className="label-text">{SEARCH_FIELD_LABEL}</span>
              <input
                className="input input-bordered w-full"
                value={queryText}
                onChange={(event) => setQueryText(event.target.value)}
                required
              />
            </label>

            <button
              type="submit"
              className="btn btn-primary w-full"
              disabled={searchLoading || operationInFlight}
              aria-busy={searchLoading}
            >
              {SEARCH_ACTION_LABEL}
            </button>
          </div>
        </form>

        {phase === 'search' ? (
          <>
            <VademecumSearchFeedback
              loading={searchLoading}
              empty={
                searchAttempted &&
                !searchLoading &&
                !searchErrorCode &&
                results.length === 0 &&
                totalRows === 0
              }
              errorCode={searchErrorCode}
            />

            <ul className="space-y-3">
              {results.map((item) => (
                <li key={item.nregistro}>
                  <button
                    type="button"
                    className="card w-full bg-base-100 border border-base-300 shadow-sm text-left transition hover:border-primary/40"
                    onClick={() => void openDetail(item)}
                  >
                    <div className="card-body space-y-1 p-4">
                      <p className="font-semibold text-base-content">{item.commercialName}</p>
                      {item.dose?.trim() ? (
                        <p className="text-sm text-base-content/80">{item.dose.trim()}</p>
                      ) : null}
                      {item.presentationHint?.trim() ? (
                        <p className="text-sm text-base-content/70">{item.presentationHint.trim()}</p>
                      ) : null}
                    </div>
                  </button>
                </li>
              ))}
            </ul>

            {hasMoreResults ? (
              <button
                type="button"
                className="btn btn-outline btn-secondary w-full"
                disabled={searchLoading}
                onClick={() => void runSearch(searchPage + 1, false)}
              >
                {LOAD_MORE_LABEL}
              </button>
            ) : null}
          </>
        ) : (
          <VademecumDetailPanel
            detail={detail}
            loading={detailLoading}
            errorCode={detailErrorCode}
            actionDisabled={operationInFlight}
            onBack={backToResults}
            onAddToCatalog={openConfirm}
          />
        )}
      </section>

      {confirmOpen && detail ? (
        <dialog className="modal modal-open" aria-labelledby="vademecum-confirm-title">
          <div className="modal-box max-w-md">
            <h2 id="vademecum-confirm-title" className="text-lg font-bold text-primary">
              {CONFIRM_ADD_TITLE}
            </h2>
            <p className="mt-2 text-sm text-base-content/80">{CONFIRM_ADD_NOTICE}</p>

            <form className="mt-4 space-y-3" onSubmit={(event) => void submitConfirm(event)}>
              {marketed.length > 1 ? (
                <label className="form-control w-full">
                  <span className="label-text">{PRESENTATION_CHOICE_LABEL}</span>
                  <select
                    className="select select-bordered w-full"
                    value={presentationCode}
                    onChange={(event) => {
                      const nextCode = event.target.value;
                      setPresentationCode(nextCode);
                      applyConfirmPreview(detail, nextCode);
                    }}
                    required
                  >
                    <option value="">Elige una presentación</option>
                    {marketed.map((row) => (
                      <option key={row.nationalCode} value={row.nationalCode}>
                        {row.name}
                      </option>
                    ))}
                  </select>
                </label>
              ) : null}

              <label className="form-control w-full">
                <span className="label-text">{FIELD_NAME}</span>
                <input
                  className="input input-bordered w-full"
                  value={confirmName}
                  onChange={(event) => setConfirmName(event.target.value)}
                  required
                />
              </label>

              <label className="form-control w-full">
                <span className="label-text">{FIELD_PRESENTATION}</span>
                <input
                  className="input input-bordered w-full"
                  value={confirmPresentation}
                  onChange={(event) => setConfirmPresentation(event.target.value)}
                  required
                />
              </label>

              <label className="form-control w-full">
                <span className="label-text">{FIELD_CONCENTRATION}</span>
                <input
                  className="input input-bordered w-full"
                  value={confirmConcentration}
                  onChange={(event) => setConfirmConcentration(event.target.value)}
                />
              </label>

              <label className="form-control w-full">
                <span className="label-text">{FIELD_NOTES}</span>
                <textarea
                  className="textarea textarea-bordered w-full"
                  value={confirmNotes}
                  onChange={(event) => setConfirmNotes(event.target.value)}
                />
              </label>

              {confirmErrorCode ? (
                <p className="text-sm text-error" role="alert">
                  {vademecumMessageForCode(confirmErrorCode)}
                </p>
              ) : null}

              <div className="modal-action flex flex-col gap-2 sm:flex-row">
                <button
                  type="submit"
                  className="btn btn-primary flex-1"
                  disabled={operationInFlight}
                  aria-busy={operationInFlight}
                >
                  {CONFIRM_SAVE_LABEL}
                </button>
                <button
                  type="button"
                  className="btn btn-outline btn-secondary flex-1"
                  disabled={operationInFlight}
                  onClick={() => {
                    setConfirmOpen(false);
                    setConfirmErrorCode(null);
                  }}
                >
                  {CONFIRM_CANCEL_LABEL}
                </button>
              </div>
            </form>
          </div>
          <form method="dialog" className="modal-backdrop">
            <button
              type="button"
              aria-label="Cerrar"
              onClick={() => {
                setConfirmOpen(false);
                setConfirmErrorCode(null);
              }}
            />
          </form>
        </dialog>
      ) : null}

      {scanOpen ? (
        <MedicineBoxScanSession
          recognitionAvailable={scan.recognitionAvailable}
          onClose={() => setScanOpen(false)}
          onOpenPrivacyInfo={scan.onOpenPrivacyInfo}
          onCaptureMedicineBoxImage={scan.onCaptureMedicineBoxImage}
          onRecognizeMedicineBox={scan.onRecognizeMedicineBox}
          onRecordScanTelemetry={scan.onRecordScanTelemetry}
          onDiscardMedicineBoxImage={scan.onDiscardMedicineBoxImage}
          onFindCimaMedicinesForLabel={scan.onFindCimaMedicinesForLabel}
          onTryRestorePreview={scan.onTryRestoreMedicineBoxPreview}
          onManualRegister={(draft) => {
            setScanOpen(false);
            onOpenProductsWithDraft(draft);
          }}
          onSelectCimaNregistro={(nregistro) => {
            setScanOpen(false);
            void openDetail({
              nregistro,
              commercialName: '',
              dose: null,
              presentationHint: null,
            });
          }}
        />
      ) : null}
    </main>
  );
}