import { useEffect, useState, type FormEvent } from 'react';
import type { MedicineBoxProductDraft } from '../../application/scan/medicine-box-label-view.js';
import { MedicineBoxScanSession } from '../scan/MedicineBoxScanSession.js';
import type { MedicineBoxScanScreenCallbacks } from '../scan/medicine-box-scan-screen-props.js';
import { useAppScreenStore } from '../navigation/app-screen-store.js';
import type { Result } from '../../application/result.js';
import type { ProductView } from '../../application/products/product-view.js';
import type { RegisterProductCommand } from '../../application/products/register-product.js';
import type { EditProductCommand } from '../../application/products/edit-product.js';
import {
  ACTIVE_STATUS_LABEL,
  ADD_PRODUCT_LABEL,
  SCAN_MEDICINE_LABEL,
  BACK_HOME_LABEL,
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

export function ProductsScreen({
  onBack,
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

  return (
    <main className="w-full min-h-0 bg-base-200 p-4 pb-4">
      <div className="mx-auto w-full max-w-md space-y-4">
        <header className="flex flex-wrap items-center justify-between gap-2">
          <h1 className="text-2xl font-bold text-primary">{PRODUCTS_TITLE}</h1>
          {onBack ? (
            <button type="button" className="btn btn-ghost btn-sm" onClick={onBack}>
              {BACK_HOME_LABEL}
            </button>
          ) : null}
        </header>

        <div className="flex flex-col gap-2">
          {onOpenSchedules ? (
            <button type="button" className="btn btn-outline btn-secondary w-full" onClick={onOpenSchedules}>
              Pautas y horarios
            </button>
          ) : null}
          <button
            type="button"
            className="btn btn-primary w-full"
            disabled={operationInFlight}
            onClick={() => openCreateForm()}
          >
            {ADD_PRODUCT_LABEL}
          </button>
          <button
            type="button"
            className="btn btn-outline btn-secondary w-full"
            disabled={operationInFlight}
            onClick={() => setScanOpen(true)}
          >
            {SCAN_MEDICINE_LABEL}
          </button>
        </div>

        {formMode ? (
          <form
            className="card bg-base-100 border border-base-300 shadow-sm"
            onSubmit={(event) => void submitForm(event)}
          >
            <div className="card-body space-y-3">
              {formMode === 'create' ? (
                <p className="text-sm text-base-content/80">{REGISTER_PURPOSE_NOTICE}</p>
              ) : null}

              <label className="form-control w-full">
                <span className="label-text">{FIELD_NAME}</span>
                <input
                  className="input input-bordered w-full"
                  value={form.name}
                  onChange={(event) => setForm({ ...form, name: event.target.value })}
                  required
                />
              </label>

              <label className="form-control w-full">
                <span className="label-text">{FIELD_TYPE}</span>
                <select
                  className="select select-bordered w-full"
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

              <label className="form-control w-full">
                <span className="label-text">{FIELD_PRESENTATION}</span>
                <input
                  className="input input-bordered w-full"
                  value={form.presentation}
                  onChange={(event) => setForm({ ...form, presentation: event.target.value })}
                  required
                />
              </label>

              <label className="form-control w-full">
                <span className="label-text">{FIELD_CONCENTRATION}</span>
                <input
                  className="input input-bordered w-full"
                  value={form.concentration}
                  onChange={(event) => setForm({ ...form, concentration: event.target.value })}
                />
              </label>

              <label className="form-control w-full">
                <span className="label-text">{FIELD_NOTES}</span>
                <textarea
                  className="textarea textarea-bordered w-full"
                  value={form.notes}
                  onChange={(event) => setForm({ ...form, notes: event.target.value })}
                />
              </label>

              <div className="flex flex-col gap-2 sm:flex-row">
                <button
                  type="submit"
                  className="btn btn-primary flex-1"
                  disabled={operationInFlight}
                  aria-busy={operationInFlight}
                >
                  {SAVE_PRODUCT_LABEL}
                </button>
                <button
                  type="button"
                  className="btn btn-outline btn-secondary flex-1"
                  disabled={operationInFlight}
                  onClick={() => {
                    setFormMode(null);
                    setEditingId(null);
                    setErrorCode(null);
                  }}
                >
                  {CANCEL_EDIT_LABEL}
                </button>
              </div>
            </div>
          </form>
        ) : null}

        {errorCode ? (
          <p className="text-sm text-error" role="alert">
            {productMessageForCode(errorCode)}
          </p>
        ) : null}

        <ul className="space-y-3">
          {items.map((item) => (
            <li key={item.id} className="card bg-base-100 border border-base-300 shadow-sm">
              <div className="card-body space-y-2 p-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="text-left">
                    <p className="font-semibold text-base-content">{item.name}</p>
                    <p className="text-sm text-base-content/80">
                      {item.productType === 'medication'
                        ? TYPE_MEDICATION_LABEL
                        : TYPE_SUPPLEMENT_LABEL}{' '}
                      · {item.presentation}
                    </p>
                    <p className="text-sm text-base-content">
                      {item.active ? ACTIVE_STATUS_LABEL : INACTIVE_STATUS_LABEL}
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    className="btn btn-outline btn-secondary btn-sm"
                    disabled={operationInFlight}
                    onClick={() => openEditForm(item)}
                  >
                    {EDIT_LABEL}
                  </button>
                  {item.active ? (
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      disabled={operationInFlight}
                      onClick={() =>
                        void runMutation(() => onDeactivateProduct({ id: item.id }))
                      }
                    >
                      {DEACTIVATE_LABEL}
                    </button>
                  ) : null}
                  <button
                    type="button"
                    className="btn btn-error btn-outline btn-sm"
                    disabled={operationInFlight}
                    onClick={() => {
                      if (!globalThis.confirm?.(DELETE_CONFIRM_MESSAGE)) {
                        return;
                      }
                      void runMutation(() => onDeleteProduct({ id: item.id }));
                    }}
                  >
                    {DELETE_LABEL}
                  </button>
                </div>
              </div>
            </li>
          ))}
        </ul>
      </div>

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
            openCreateForm(draft);
          }}
          onSelectCimaNregistro={(nregistro) => {
            setScanOpen(false);
            onOpenVademecumWithNregistro(nregistro);
          }}
        />
      ) : null}
    </main>
  );
}