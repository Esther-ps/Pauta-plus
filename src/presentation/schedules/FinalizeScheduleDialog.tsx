import { useEffect, useId, useState } from 'react';
import { CivilDateField } from '../ui/CivilDateField.js';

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
  const [endDate, setEndDate] = useState(initialEndIso);

  useEffect(() => {
    if (open) {
      setEndDate(initialEndIso);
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
            value={endDate}
            onChange={setEndDate}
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
            disabled={busy || !endDate}
            onClick={() => onConfirm(endDate)}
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