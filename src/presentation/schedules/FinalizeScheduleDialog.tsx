import { useEffect, useId, useRef, useState } from 'react';
import { CivilDateField, type CivilDateFieldHandle } from '../ui/CivilDateField.js';

export type FinalizeScheduleDialogProps = {
  open: boolean;
  busy: boolean;
  initialEndIso: string;
  minEndIso: string;
  fieldError?: string | null;
  onCancel: () => void;
  onConfirm: (endDateIso: string) => void;
};

export function FinalizeScheduleDialog({
  open,
  busy,
  initialEndIso,
  minEndIso,
  fieldError,
  onCancel,
  onConfirm,
}: FinalizeScheduleDialogProps) {
  const titleId = useId();
  const fieldRef = useRef<CivilDateFieldHandle>(null);
  const [endDate, setEndDate] = useState(initialEndIso);
  const [fieldValid, setFieldValid] = useState(true);

  useEffect(() => {
    if (open) {
      setEndDate(initialEndIso);
      setFieldValid(true);
    }
  }, [open, initialEndIso]);

  if (!open) {
    return null;
  }

  return (
    <dialog className="modal modal-open" aria-labelledby={titleId}>
      <div className="modal-box max-w-md space-y-4">
        <h2 id={titleId} className="pauta-text-screen-title text-base">
          Finalizar pauta
        </h2>
        <p className="pauta-text-support">
          Indica la fecha de finalización en formato DD/MM/AA. Debe ser hoy o una fecha posterior.
        </p>
        <label className="pauta-field">
          <span className="pauta-field-label">Fecha de finalización</span>
          <CivilDateField
            ref={fieldRef}
            value={endDate}
            onChange={setEndDate}
            onValidityChange={setFieldValid}
            min={minEndIso}
            required
            disabled={busy}
          />
        </label>
        {fieldError ? (
          <p className="pauta-text-support text-error" role="alert">
            {fieldError}
          </p>
        ) : null}
        <div className="modal-action flex flex-col gap-2 sm:flex-row">
          <button type="button" className="pauta-btn-ghost min-h-12 flex-1" disabled={busy} onClick={onCancel}>
            Cancelar
          </button>
          <button
            type="button"
            className="pauta-btn-primary min-h-12 flex-1"
            disabled={busy || !fieldValid}
            onClick={() => {
              const committed = fieldRef.current?.commit();
              if (!committed) return;
              onConfirm(committed);
            }}
          >
            Finalizar
          </button>
        </div>
      </div>
      <form method="dialog" className="modal-backdrop">
        <button type="button" aria-label="Cerrar" disabled={busy} onClick={onCancel} />
      </form>
    </dialog>
  );
}