import { useRef, useState } from 'react';
import type { ProductView } from '../../application/products/product-view.js';
import type { RegisterScheduleCommand } from '../../application/schedules/register-schedule.js';
import type { ScheduleView } from '../../application/schedules/schedule-view.js';
import { PanelCloseButton } from '../ui/PanelCloseButton.js';
import {
  FREQUENCY_LABELS,
  WEEKDAYS,
  formatScheduleDateLong,
  formatScheduleTime24,
} from './schedule-content.js';

export type SavePointerClick = {
  clientX: number;
  clientY: number;
  timeStamp: number;
};

type ScheduleFormProps = {
  products: readonly ProductView[];
  schedule: ScheduleView | null;
  saving: boolean;
  error: string | null;
  onSave: (command: RegisterScheduleCommand, pointerClick: SavePointerClick | null) => void;
  onCancel: () => void;
};

export function ScheduleForm({
  products,
  schedule,
  saving,
  error,
  onSave,
  onCancel,
}: ScheduleFormProps) {
  const [productId, setProductId] = useState(schedule?.productId ?? '');
  const [doseAmount, setDoseAmount] = useState(schedule?.doseAmount ?? '');
  const [doseUnit, setDoseUnit] = useState(schedule?.doseUnit ?? '');
  const [times, setTimes] = useState(schedule?.times ?? ['']);
  const [frequency, setFrequency] = useState<string>(schedule?.frequency ?? 'daily');
  const [weekdays, setWeekdays] = useState<readonly number[]>(schedule?.weekdays ?? []);
  const [startDate, setStartDate] = useState(schedule?.startDate ?? '');
  const [endDate, setEndDate] = useState(schedule?.endDate ?? '');
  const [temporary, setTemporary] = useState(Boolean(schedule?.endDate));
  const savePointerClick = useRef<SavePointerClick | null>(null);
  const primaryTime = times[0] ?? '';

  function changeFrequency(value: string) {
    setFrequency(value);
    if (value !== 'weekly') {
      setWeekdays([]);
    }
    if (value === 'once') {
      setTemporary(false);
      setEndDate('');
    }
  }

  return (
    <form
      className="pauta-panel pauta-stack-4 pb-32"
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        const pointerClick = savePointerClick.current;
        savePointerClick.current = null;
        onSave(
          {
            productId,
            doseAmount,
            doseUnit,
            times,
            frequency,
            weekdays,
            startDate,
            endDate: temporary ? endDate : null,
          },
          pointerClick,
        );
      }}
    >
      <div className="flex items-center gap-2">
        <PanelCloseButton label="Cancelar" onClick={onCancel} disabled={saving} />
        <h2 className="pauta-text-name">{schedule ? 'Editar pauta' : 'Añadir pauta'}</h2>
      </div>

      <fieldset className="pauta-stack-4" disabled={saving}>
        <label className="pauta-field">
          <span className="pauta-field-label">Medicamento o suplemento</span>
          <select
            className="pauta-select"
            required
            value={productId}
            onChange={(event) => setProductId(event.target.value)}
          >
            <option value="" disabled>
              Selecciona un producto
            </option>
            {schedule && !schedule.productActive ? (
              <option value={schedule.productId} disabled>
                {schedule.productName} (inactivo)
              </option>
            ) : null}
            {products.map((product) => (
              <option value={product.id} key={product.id}>
                {product.name}
              </option>
            ))}
          </select>
        </label>

        <label className="pauta-field">
          <span className="pauta-field-label">Dosis</span>
          <input
            className="pauta-input pauta-text-hero min-h-[3.25rem] border-0 border-b border-base-content/15 bg-transparent px-0 shadow-none focus:outline-none"
            required
            inputMode="decimal"
            value={doseAmount}
            onChange={(event) => setDoseAmount(event.target.value)}
          />
        </label>

        <label className="pauta-field">
          <span className="pauta-field-label">Unidad de la dosis</span>
          <input
            className="pauta-input"
            required
            value={doseUnit}
            onChange={(event) => setDoseUnit(event.target.value)}
          />
        </label>

        <fieldset className="space-y-3">
          <legend className="pauta-field-label mb-2">Horarios de toma</legend>
          <label className="pauta-field">
            <span className="pauta-field-label">Hora principal</span>
            <input
              className="pauta-input pauta-text-hero min-h-[3.25rem] border-0 border-b border-base-content/15 bg-transparent px-0 shadow-none focus:outline-none"
              type="time"
              required
              value={primaryTime}
              onChange={(event) => {
                const value = event.target.value;
                setTimes((current) => {
                  if (current.length === 0) {
                    return [value];
                  }
                  return current.map((hour, position) => (position === 0 ? value : hour));
                });
              }}
            />
            {primaryTime ? (
              <span className="pauta-text-support">{formatScheduleTime24(primaryTime)} (24 h)</span>
            ) : null}
          </label>

          {times.slice(1).map((time, offset) => {
            const index = offset + 1;
            return (
              <div className="flex flex-wrap items-end gap-2" key={index}>
                <label className="pauta-field min-w-0 flex-1">
                  <span className="pauta-field-label">Hora de toma {index + 1}</span>
                  <input
                    className="pauta-input"
                    type="time"
                    required
                    value={time}
                    onChange={(event) => {
                      const value = event.target.value;
                      setTimes((current) =>
                        current.map((hour, position) => (position === index ? value : hour)),
                      );
                    }}
                  />
                </label>
                <button
                  type="button"
                  className="pauta-btn-secondary"
                  onClick={() => setTimes((current) => current.filter((_, position) => position !== index))}
                >
                  Quitar hora {index + 1}
                </button>
              </div>
            );
          })}

          <button
            type="button"
            className="pauta-btn-secondary w-full"
            onClick={() => setTimes((current) => [...current, ''])}
          >
            Añadir horario
          </button>
        </fieldset>

        <label className="pauta-field">
          <span className="pauta-field-label">Frecuencia</span>
          <select
            className="pauta-select"
            value={frequency}
            onChange={(event) => changeFrequency(event.target.value)}
          >
            {Object.entries(FREQUENCY_LABELS).map(([value, label]) => (
              <option value={value} key={value}>
                {label}
              </option>
            ))}
          </select>
        </label>

        {frequency === 'weekly' ? (
          <fieldset className="grid grid-cols-2 gap-x-2 gap-y-2">
            <legend className="pauta-field-label col-span-2 mb-1">Días de la semana</legend>
            {WEEKDAYS.map(({ value, label }) => (
              <label key={value} className="flex min-h-12 items-center gap-2 pauta-text-body">
                <input
                  type="checkbox"
                  className="checkbox checkbox-primary rounded-[var(--radius-pauta)]"
                  checked={weekdays.includes(value)}
                  onChange={(event) => {
                    const checked = event.target.checked;
                    setWeekdays((current) =>
                      checked ? [...current, value] : current.filter((day) => day !== value),
                    );
                  }}
                />
                {label}
              </label>
            ))}
          </fieldset>
        ) : null}

        <label className="pauta-field">
          <span className="pauta-field-label">
            {frequency === 'once' ? 'Fecha de toma' : 'Fecha de inicio'}
          </span>
          <input
            className="pauta-input"
            type="date"
            required
            value={startDate}
            onChange={(event) => setStartDate(event.target.value)}
          />
          {startDate ? (
            <span className="pauta-text-support">{formatScheduleDateLong(startDate)}</span>
          ) : null}
        </label>

        {frequency !== 'once' ? (
          <label className="pauta-field">
            <span className="pauta-field-label">Duración</span>
            <select
              className="pauta-select"
              value={temporary ? 'temporary' : 'indefinite'}
              onChange={(event) => {
                const hasEnd = event.target.value === 'temporary';
                setTemporary(hasEnd);
                if (!hasEnd) {
                  setEndDate('');
                }
              }}
            >
              <option value="indefinite">Indefinida</option>
              <option value="temporary">Temporal</option>
            </select>
          </label>
        ) : null}

        {temporary ? (
          <label className="pauta-field">
            <span className="pauta-field-label">Fecha de finalización</span>
            <input
              className="pauta-input"
              type="date"
              required
              value={endDate}
              onChange={(event) => setEndDate(event.target.value)}
            />
            {endDate ? (
              <span className="pauta-text-support">{formatScheduleDateLong(endDate)}</span>
            ) : null}
          </label>
        ) : null}

        {error ? (
          <p className="pauta-text-support text-error" role="alert">
            {error}
          </p>
        ) : null}
      </fieldset>

      <div className="pauta-sticky-actions">
        <div className="pauta-sticky-actions-inner">
          <button
            type="submit"
            className="pauta-btn-primary w-full"
            aria-busy={saving}
            onClick={({ detail, clientX, clientY, timeStamp }) => {
              savePointerClick.current = detail > 0 ? { clientX, clientY, timeStamp } : null;
            }}
          >
            Guardar
          </button>
        </div>
      </div>
    </form>
  );
}