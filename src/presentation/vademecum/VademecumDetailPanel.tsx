import type { CimaMedicineDetail } from '../../application/cima/preview-cima-product-draft.js';
import {
  ADD_TO_CATALOG_LABEL,
  BACK_TO_RESULTS_LABEL,
  CIMA_ATTRIBUTION_TITLE,
  CIMA_DISCLAIMER,
  DETAIL_ACTIVE_INGREDIENTS,
  DETAIL_CONCENTRATION,
  DETAIL_HOLDER,
  DETAIL_PHARMACEUTICAL_FORM,
  DETAIL_PRESCRIPTION,
  DETAIL_PRESENTATIONS,
  DETAIL_ROUTES,
  DETAIL_LOADING_LABEL,
  DOC_TYPE_LEAFLET_LABEL,
  DOC_TYPE_TECHNICAL_LABEL,
  DOCUMENTS_SECTION_LABEL,
} from './vademecum-content.js';
import { vademecumMessageForCode } from './vademecum-messages.js';

export type VademecumDetailPanelProps = {
  detail: CimaMedicineDetail | null;
  loading: boolean;
  errorCode: string | null;
  actionDisabled: boolean;
  onBack: () => void;
  onAddToCatalog: () => void;
};

function formatIngredients(detail: CimaMedicineDetail): string {
  if (detail.activeIngredients.length > 0) {
    return detail.activeIngredients
      .map((row) => {
        const amount = row.amount?.trim();
        const unit = row.unit?.trim();
        if (amount && unit) {
          return `${row.name.trim()} ${amount} ${unit}`;
        }
        return row.name.trim();
      })
      .join(', ');
  }
  return detail.activeIngredientsText?.trim() ?? '—';
}

function documentLabel(type: 1 | 2): string {
  return type === 1 ? DOC_TYPE_TECHNICAL_LABEL : DOC_TYPE_LEAFLET_LABEL;
}

function openExternal(url: string): void {
  if (typeof globalThis.open === 'function') {
    globalThis.open(url, '_blank', 'noopener,noreferrer');
  }
}

export function VademecumDetailPanel({
  detail,
  loading,
  errorCode,
  actionDisabled,
  onBack,
  onAddToCatalog,
}: VademecumDetailPanelProps) {
  if (loading) {
    return (
      <p className="pauta-panel pauta-text-support" role="status">
        <span className="loading loading-spinner loading-sm mr-2" aria-hidden="true" />
        {DETAIL_LOADING_LABEL}
      </p>
    );
  }

  if (errorCode) {
    return (
      <div className="pauta-panel pauta-stack-4">
        <p className="pauta-text-support text-error" role="alert">
          {vademecumMessageForCode(errorCode)}
        </p>
        <button type="button" className="pauta-btn-secondary w-full" onClick={onBack}>
          {BACK_TO_RESULTS_LABEL}
        </button>
      </div>
    );
  }

  if (!detail) {
    return null;
  }

  const photo = detail.photos[0];
  const form =
    detail.pharmaceuticalForm?.trim() ||
    detail.simplifiedPharmaceuticalForm?.trim() ||
    '—';

  return (
    <article className="pauta-panel pauta-stack-4">
      {photo ? (
        <img
          src={photo.url}
          alt=""
          className="mx-auto max-h-40 rounded-[var(--radius-pauta)] object-contain"
        />
      ) : null}

      <header className="space-y-2">
        <h2 className="pauta-text-name text-[1.25rem] font-semibold">{detail.commercialName}</h2>
        <div className="pauta-text-support space-y-1">
          <p className="font-medium text-base-content">{CIMA_ATTRIBUTION_TITLE}</p>
          <p>{CIMA_DISCLAIMER}</p>
        </div>
      </header>

      <dl className="pauta-text-support space-y-2">
        <div>
          <dt className="font-medium text-base-content">{DETAIL_ACTIVE_INGREDIENTS}</dt>
          <dd>{formatIngredients(detail)}</dd>
        </div>
        <div>
          <dt className="font-medium text-base-content">{DETAIL_CONCENTRATION}</dt>
          <dd>{detail.dose?.trim() || '—'}</dd>
        </div>
        <div>
          <dt className="font-medium text-base-content">{DETAIL_PHARMACEUTICAL_FORM}</dt>
          <dd>{form}</dd>
        </div>
        <div>
          <dt className="font-medium text-base-content">{DETAIL_ROUTES}</dt>
          <dd>{detail.administrationRoutes.length > 0 ? detail.administrationRoutes.join(', ') : '—'}</dd>
        </div>
        {detail.presentations.length > 0 ? (
          <div>
            <dt className="font-medium text-base-content">{DETAIL_PRESENTATIONS}</dt>
            <dd>
              <ul className="list-disc pl-5">
                {detail.presentations.map((row) => (
                  <li key={row.nationalCode}>{row.name}</li>
                ))}
              </ul>
            </dd>
          </div>
        ) : null}
        {detail.prescriptionConditions?.trim() ? (
          <div>
            <dt className="font-medium text-base-content">{DETAIL_PRESCRIPTION}</dt>
            <dd>{detail.prescriptionConditions.trim()}</dd>
          </div>
        ) : null}
        {detail.holderLaboratory?.trim() ? (
          <div>
            <dt className="font-medium text-base-content">{DETAIL_HOLDER}</dt>
            <dd>{detail.holderLaboratory.trim()}</dd>
          </div>
        ) : null}
      </dl>

      {detail.documents.length > 0 ? (
        <section className="space-y-2">
          <h3>{DOCUMENTS_SECTION_LABEL}</h3>
          <div className="flex flex-col gap-2">
            {detail.documents.map((doc) => (
              <button
                key={`${doc.type}-${doc.url}`}
                type="button"
                className="pauta-btn-secondary min-h-12 w-full justify-start text-left"
                onClick={() => openExternal(doc.htmlUrl ?? doc.url)}
              >
                {documentLabel(doc.type)}
              </button>
            ))}
          </div>
        </section>
      ) : null}

      <button type="button" className="pauta-btn-primary w-full" disabled={actionDisabled} onClick={onAddToCatalog}>
        {ADD_TO_CATALOG_LABEL}
      </button>
      <button type="button" className="pauta-btn-ghost w-full" onClick={onBack}>
        {BACK_TO_RESULTS_LABEL}
      </button>
    </article>
  );
}