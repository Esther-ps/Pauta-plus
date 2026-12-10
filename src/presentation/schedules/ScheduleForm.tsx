import { useRef, useState } from 'react';
import type { ProductView } from '../../application/products/product-view.js';
import type { RegisterScheduleCommand } from '../../application/schedules/register-schedule.js';
import type { ScheduleView } from '../../application/schedules/schedule-view.js';
import { FREQUENCY_LABELS, WEEKDAYS } from './schedule-content.js';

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
      className="card border border-base-300 bg-base-100 shadow-sm"
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        const pointerClick = savePointerClick.current;
        savePointerClick.current = null;
        onSave({
          productId,
          doseAmount,
          doseUnit,
          times,
          frequency,
          weekdays,
          startDate,
          endDate: temporary ? endDate : null,
        }, pointerClick);
      }}
    >
      <div className="card-body gap-4 p-4">
        <h2 className="card-title">{schedule ? 'Editar pauta' : 'Añadir pauta'}</h2>
        <fieldset className="flex flex-col gap-4" disabled={saving}>
          <label className="flex flex-col gap-1">
            Medicamento o suplemento
            <select
              className="select select-bordered w-full"
              required
              value={productId}
              onChange={(event) => setProductId(event.target.value)}
            >
              <option value="" disabled>Selecciona un producto</option>
              {schedule && !schedule.productActive ? (
                <option value={schedule.productId} disabled>
                  {schedule.productName} (inactivo)
                </option>
              ) : null}
              {products.map((product) => (
                <option value={product.id} key={product.id}>{product.name}</option>
              ))}
            </select>
          </label>

          <div className="grid grid-cols-2 gap-3">
            <label className="flex min-w-0 flex-col gap-1">
              Dosis
              <input
                className="input input-bordered w-full"
                required
                inputMode="decimal"
                value={doseAmount}
                onChange={(event) => setDoseAmount(event.target.value)}
              />
            </label>
            <label className="flex min-w-0 flex-col gap-1">
              Unidad de la dosis
              <input
                className="input input-bordered w-full"
                required
                value={doseUnit}
                onChange={(event) => setDoseUnit(event.target.value)}
              />
            </label>
          </div>

          <fieldset className="space-y-2">
            <legend className="mb-1">Horarios de toma</legend>
            {times.map((time, index) => (
              <div className="flex flex-wrap items-end gap-2" key={index}>
                <label className="flex min-w-0 flex-1 flex-col gap-1">
                  Hora de toma {index + 1}
                  <input
                    className="input input-bordered w-full"
                    type="time"
                    required
                    value={time}
                    onChange={(event) => {
                      const value = event.target.value;
                      setTimes((current) => current.map((hour, position) => position === index ? value : hour));
                    }}
                  />
                </label>
                {times.length > 1 ? (
                  <button
                    type="button"
                    className="btn btn-outline"
                    onClick={() => setTimes((current) => current.filter((_, position) => position !== index))}
                  >
                    Quitar hora {index + 1}
                  </button>
                ) : null}
              </div>
            ))}
            <button
              type="button"
              className="btn btn-outline btn-secondary"
              onClick={() => setTimes((current) => [...current, ''])}
            >
              Añadir horario
            </button>
          </fieldset>

          <label className="flex flex-col gap-1">
            Frecuencia
            <select
              className="select select-bordered w-full"
              value={frequency}
              onChange={(event) => changeFrequency(event.target.value)}
            >
              {Object.entries(FREQUENCY_LABELS).map(([value, label]) => (
                <option value={value} key={value}>{label}</option>
              ))}
            </select>
          </label>

          {frequency === 'weekly' ? (
            <fieldset className="grid grid-cols-2 gap-x-2">
              <legend className="mb-1">Días de la semana</legend>
              {WEEKDAYS.map(({ value, label }) => (
                <label key={value} className="flex min-h-11 items-center gap-2">
                  <input
                    type="checkbox"
                    className="checkbox checkbox-primary"
                    checked={weekdays.includes(value)}
                    onChange={(event) => {
                      const checked = event.target.checked;
                      setWeekdays((current) => checked
                        ? [...current, value]
                        : current.filter((day) => day !== value));
                    }}
                  />
                  {label}
                </label>
              ))}
            </fieldset>
          ) : null}

          <label className="flex flex-col gap-1">
            {frequency === 'once' ? 'Fecha de toma' : 'Fecha de inicio'}
            <input
              className="input input-bordered w-full"
              type="date"
              required
              value={startDate}
              onChange={(event) => setStartDate(event.target.value)}
            />
          </label>

          {frequency !== 'once' ? (
            <label className="flex flex-col gap-1">
              Duración
              <select
                className="select select-bordered w-full"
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
            <label className="flex flex-col gap-1">
              Fecha de finalización
              <input
                className="input input-bordered w-full"
                type="date"
                required
                value={endDate}
                onChange={(event) => setEndDate(event.target.value)}
              />
            </label>
          ) : null}
          {error ? <p className="text-sm text-error" role="alert">{error}</p> : null}
          <div className="flex flex-col gap-2 sm:flex-row">
            <button
              type="submit"
              className="btn btn-primary flex-1"
              aria-busy={saving}
              onClick={({ detail, clientX, clientY, timeStamp }) => {
                savePointerClick.current = detail > 0 ? { clientX, clientY, timeStamp } : null;
              }}
            >
              Guardar
            </button>
            <button type="button" className="btn btn-outline btn-secondary flex-1" onClick={onCancel}>
              Cancelar
            </button>
          </div>
        </fieldset>
      </div>
    </form>
  );
}
