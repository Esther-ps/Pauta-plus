import { useEffect, useState, type FormEvent } from 'react';
import type { MedicineBoxProductDraft } from '../../application/scan/medicine-box-label-view.js';
import { MedicineBoxScanSession } from '../scan/MedicineBoxScanSession.js';
import {
  buildMedicineBoxScanSessionProps,
  type MedicineBoxScanScreenCallbacks,
} from '../scan/medicine-box-scan-screen-props.js';
import { useAppScreenStore } from '../navigation/app-screen-store.js';
import type { Result } from '../../application/result.js';
import type { ProductView } from '../../application/products/product-view.js';
import type { RegisterProductCommand } from '../../application/products/register-product.js';
import type { EditProductCommand } from '../../application/products/edit-product.js';
import {
  ACTIVE_STATUS_LABEL,
  ADD_PRODUCT_LABEL,
  SCAN_MEDICINE_LABEL,
  CANCEL_EDIT_LABEL,
  DEACTIVATE_LABEL,
  DELETE_CONFIRM_MESSAGE,
  DELETE_LABEL,
  EDIT_LABEL,
  FIELD_CONCENTRATION,
  FIELD_NAME,
  FIELD_NOTES,
  FIELD_PRESENTATION,
  FIELD_TYPE,
  INACTIVE_STATUS_LABEL,
  PRODUCTS_TITLE,
  REGISTER_PURPOSE_NOTICE,
  SAVE_PRODUCT_LABEL,
  TYPE_MEDICATION_LABEL,
  TYPE_SUPPLEMENT_LABEL,
} from './product-content.js';
import { productMessageForCode } from './product-messages.js';
import { useProductsUiStore } from './products-ui-store.js';
import { extractProductPackQuantity, formatProductDisplay } from './format-product-display.js';
import { PanelCloseButton } from '../ui/PanelCloseButton.js';
import { RowActionsMenu } from '../ui/RowActionsMenu.js';

export type ProductsScreenProps = {
  onBack?: () => void;
  onOpenSchedules?: () => void;
  onFindProducts: () => Promise<Result<ProductView[]>>;
  onRegisterProduct: (command: RegisterProductCommand) => Promise<Result<ProductView>>;
  onEditProduct: (command: EditProductCommand) => Promise<Result<ProductView>>;
  onDeactivateProduct: (command: { id: string }) => Promise<Result<ProductView>>;
  onDeleteProduct: (command: { id: string }) => Promise<Result<ProductView>>;
  scan: MedicineBoxScanScreenCallbacks;
  onOpenVademecumWithNregistro: (nregistro: string) => void;
};

type FormMode = 'create' | 'edit' | null;

type ProductFormState = {
  name: string;
  productType: 'medication' | 'supplement';
  presentation: string;
  concentration: string;
  notes: string;
};

const emptyForm: ProductFormState = {
  name: '',
  productType: 'medication',
  presentation: '',
  concentration: '',
  notes: '',
};

const SCHEDULES_ROW_LABEL = 'Pautas y horarios';

export function ProductsScreen({
  onOpenSchedules,
  onFindProducts,
  onRegisterProduct,
  onEditProduct,
  onDeactivateProduct,
  onDeleteProduct,
  scan,
  onOpenVademecumWithNregistro,
}: ProductsScreenProps) {
  const [items, setItems] = useState<ProductView[]>([]);
  const [formMode, setFormMode] = useState<FormMode>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [errorCode, setErrorCode] = useState<string | null>(null);
  const [scanOpen, setScanOpen] = useState(false);
  const takePendingProductDraft = useAppScreenStore((state) => state.takePendingProductDraft);
  const operationInFlight = useProductsUiStore((state) => state.operationInFlight);
  const beginOperation = useProductsUiStore((state) => state.beginOperation);
  const endOperation = useProductsUiStore((state) => state.endOperation);

  const activeItems = items.filter((item) => item.active);
  const inactiveItems = items.filter((item) => !item.active);

  async function refreshList(): Promise<void> {
    const result = await onFindProducts();
    if (result.ok) {
      setItems(result.value);
    }
  }

  useEffect(() => {
    void refreshList();
  }, []);

  useEffect(() => {
    const draft = takePendingProductDraft();
    if (!draft) {
      return;
    }
    openCreateForm(draft);
  }, [takePendingProductDraft]);

  function openCreateForm(prefill?: MedicineBoxProductDraft): void {
    setFormMode('create');
    setEditingId(null);
    setForm(
      prefill
        ? {
            name: prefill.name,
            productType: prefill.productType,
            presentation: prefill.presentation,
            concentration: prefill.concentration ?? '',
            notes: prefill.notes ?? '',
          }
        : emptyForm,
    );
    setErrorCode(null);
  }

  function openEditForm(item: ProductView): void {
    setFormMode('edit');
    setEditingId(item.id);
    setForm({
      name: item.name,
      productType: item.productType,
      presentation: item.presentation,
      concentration: item.concentration ?? '',
      notes: item.notes ?? '',
    });
    setErrorCode(null);
  }

  function closeForm(): void {
    setFormMode(null);
    setEditingId(null);
    setErrorCode(null);
  }

  async function runMutation(action: () => Promise<Result<unknown>>): Promise<void> {
    const generation = beginOperation();
    if (generation === null) {
      return;
    }

    try {
      const result = await action();
      if (!result.ok) {
        setErrorCode(result.code);
        return;
      }
      setErrorCode(null);
      setFormMode(null);
      setEditingId(null);
      setForm(emptyForm);
      await refreshList();
    } finally {
      endOperation(generation);
    }
  }

  async function submitForm(event: FormEvent): Promise<void> {
    event.preventDefault();

    const payload = {
      name: form.name,
      productType: form.productType,
      presentation: form.presentation,
      concentration: form.concentration || null,
      notes: form.notes || null,
    };

    if (formMode === 'create') {
      await runMutation(() => onRegisterProduct(payload));
      return;
    }

    if (formMode === 'edit' && editingId) {
      await runMutation(() => onEditProduct({ id: editingId, ...payload }));
    }
  }

  function renderProductRow(item: ProductView) {
    const lines = formatProductDisplay(item.name, item.productType, item.presentation);
    const pack = extractProductPackQuantity(item.presentation, item.name);

    return (
      <li key={item.id}>
        <article className="pauta-ticket">
          <div className="pauta-ticket-main">
            <div className="min-w-0 flex-1">
              <p className="pauta-text-name wrap-anywhere">{lines.title}</p>
              <p className="pauta-text-support mt-0.5 wrap-anywhere">{lines.subtitle}</p>
              {!item.active ? (
                <p className="pauta-text-support mt-1">{INACTIVE_STATUS_LABEL}</p>
              ) : null}
            </div>
            <RowActionsMenu
              items={[
                {
                  id: 'edit',
                  label: EDIT_LABEL,
                  onSelect: () => openEditForm(item),
                  disabled: operationInFlight,
                },
                ...(item.active
                  ? [
                      {
                        id: 'deactivate',
                        label: DEACTIVATE_LABEL,
                        onSelect: () => void runMutation(() => onDeactivateProduct({ id: item.id })),
                        disabled: operationInFlight,
                      },
                    ]
                  : []),
                {
                  id: 'delete',
                  label: DELETE_LABEL,
                  tone: 'danger' as const,
                  onSelect: () => {
                    if (!globalThis.confirm?.(DELETE_CONFIRM_MESSAGE)) {
                      return;
                    }
                    void runMutation(() => onDeleteProduct({ id: item.id }));
                  },
                  disabled: operationInFlight,
                },
              ]}
            />
          </div>
          {pack ? (
            <div className="pauta-ticket-stub" aria-label={`${pack.amount} ${pack.unitLabel}`}>
              <span className="pauta-ticket-amount">{pack.amount}</span>
              <span className="pauta-ticket-unit">{pack.unitLabel}</span>
            </div>
          ) : null}
        </article>
      </li>
    );
  }

  return (
    <main className="w-full min-h-0 bg-base-200">
      <div className="pauta-page">
        <header className="pauta-screen-header">
          <h1 className="pauta-text-screen-title">{PRODUCTS_TITLE}</h1>
        </header>

        {onOpenSchedules ? (
          <button type="button" className="pauta-link-row w-full" onClick={onOpenSchedules}>
            <span>{SCHEDULES_ROW_LABEL}</span>
            <ChevronIcon />
          </button>
        ) : null}

        {formMode ? (
          <form className="pauta-panel pauta-stack-4 mt-4" onSubmit={(event) => void submitForm(event)}>
            <div className="flex items-center gap-2">
              <PanelCloseButton label={CANCEL_EDIT_LABEL} onClick={closeForm} disabled={operationInFlight} />
              <h2 className="pauta-text-name">
                {formMode === 'create' ? ADD_PRODUCT_LABEL : EDIT_LABEL}
              </h2>
            </div>

            {formMode === 'create' ? (
              <p className="pauta-text-support">{REGISTER_PURPOSE_NOTICE}</p>
            ) : null}

            <label className="pauta-field">
              <span className="pauta-field-label">{FIELD_NAME}</span>
              <input
                className="pauta-input"
                value={form.name}
                onChange={(event) => setForm({ ...form, name: event.target.value })}
                required
              />
            </label>

            <label className="pauta-field">
              <span className="pauta-field-label">{FIELD_TYPE}</span>
              <select
                className="pauta-select"
                value={form.productType}
                onChange={(event) =>
                  setForm({
                    ...form,
                    productType: event.target.value as 'medication' | 'supplement',
                  })
                }
              >
                <option value="medication">{TYPE_MEDICATION_LABEL}</option>
                <option value="supplement">{TYPE_SUPPLEMENT_LABEL}</option>
              </select>
            </label>

            <label className="pauta-field">
              <span className="pauta-field-label">{FIELD_PRESENTATION}</span>
              <input
                className="pauta-input"
                value={form.presentation}
                onChange={(event) => setForm({ ...form, presentation: event.target.value })}
                required
              />
            </label>

            <label className="pauta-field">
              <span className="pauta-field-label">{FIELD_CONCENTRATION}</span>
              <input
                className="pauta-input"
                value={form.concentration}
                onChange={(event) => setForm({ ...form, concentration: event.target.value })}
              />
            </label>

            <label className="pauta-field">
              <span className="pauta-field-label">{FIELD_NOTES}</span>
              <textarea
                className="pauta-textarea"
                value={form.notes}
                onChange={(event) => setForm({ ...form, notes: event.target.value })}
              />
            </label>

            <div className="pauta-stack-2 pt-2">
              <button
                type="submit"
                className="pauta-btn-primary w-full"
                disabled={operationInFlight}
                aria-busy={operationInFlight}
              >
                {SAVE_PRODUCT_LABEL}
              </button>
            </div>
          </form>
        ) : null}

        {errorCode ? (
          <p className="pauta-text-support mt-4 text-error" role="alert">
            {productMessageForCode(errorCode)}
          </p>
        ) : null}

        {!formMode ? (
          <div className="mt-2">
            {activeItems.length > 0 ? (
              <>
                <p className="pauta-section-label">{ACTIVE_STATUS_LABEL}</p>
                <ul className="pauta-ticket-list">{activeItems.map((item) => renderProductRow(item))}</ul>
              </>
            ) : (
              <p className="pauta-text-support py-6">No hay productos activos registrados.</p>
            )}

            {inactiveItems.length > 0 ? (
              <>
                <p className="pauta-section-label">{INACTIVE_STATUS_LABEL}</p>
                <ul className="pauta-ticket-list">{inactiveItems.map((item) => renderProductRow(item))}</ul>
              </>
            ) : null}
          </div>
        ) : null}
      </div>

      {!formMode ? (
        <div className="pauta-sticky-actions">
          <div className="pauta-sticky-actions-inner">
            <button
              type="button"
              className="pauta-btn-secondary w-full"
              disabled={operationInFlight}
              onClick={() => openCreateForm()}
            >
              {ADD_PRODUCT_LABEL}
            </button>
            <button
              type="button"
              className="pauta-btn-primary w-full"
              disabled={operationInFlight}
              onClick={() => setScanOpen(true)}
            >
              {SCAN_MEDICINE_LABEL}
            </button>
          </div>
        </div>
      ) : null}

      {scanOpen ? (
        <MedicineBoxScanSession
          {...buildMedicineBoxScanSessionProps(scan, {
            onClose: () => setScanOpen(false),
            onManualRegister: (draft) => {
              setScanOpen(false);
              openCreateForm(draft);
            },
            onSelectCimaNregistro: (nregistro) => {
              setScanOpen(false);
              onOpenVademecumWithNregistro(nregistro);
            },
          })}
        />
      ) : null}
    </main>
  );
}

function ChevronIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden className="shrink-0 text-base-content/40">
      <path fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" d="M9 6l6 6-6 6" />
    </svg>
  );
}