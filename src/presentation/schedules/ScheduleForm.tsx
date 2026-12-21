import { useRef, useState } from 'react';
import type { ProductView } from '../../application/products/product-view.js';
import type { RegisterScheduleCommand } from '../../application/schedules/register-schedule.js';
import type { ScheduleView } from '../../application/schedules/schedule-view.js';
import type { ScheduleKind } from '../../domain/schedules/schedule-kind.js';
import { CivilDateField, type CivilDateFieldHandle } from '../ui/CivilDateField.js';
import { PanelCloseButton } from '../ui/PanelCloseButton.js';
import {
  FREQUENCY_LABELS,
  SCHEDULE_KIND_LABELS,
  WEEKDAYS,
  formatScheduleDateLong,
  formatScheduleTime24,
} from './schedule-content.js';

export type SavePointerClick = {
  clientX: number;
  clientY: number;
  timeStamp: number;
};

const SCHEDULE_KIND_OPTIONS: ScheduleKind[] = [
  'continuous',
  'temporary',
  'single_dose',
  'as_needed',
  'cyclic',
];

type ScheduleFormProps = {
  products: readonly ProductView[];
  schedule: ScheduleView | null;
  saving: boolean;
  error: string | null;
  onSave: (command: RegisterScheduleCommand, pointerClick: SavePointerClick | null) => void;
  onCancel: () => void;
};

function initialTimes(schedule: ScheduleView | null, kind: ScheduleKind): string[] {
  if (kind === 'as_needed') return [];
  if (schedule?.times.length) return [...schedule.times];
  return [''];
}

export function ScheduleForm({
  products,
  schedule,
  saving,
  error,
  onSave,
  onCancel,
}: ScheduleFormProps) {
  const initialKind = schedule?.scheduleKind ?? 'continuous';
  const legacyMultiTimeSingleDose =
    schedule?.scheduleKind === 'single_dose' && (schedule?.times.length ?? 0) > 1;

  const [productId, setProductId] = useState(schedule?.productId ?? '');
  const [doseAmount, setDoseAmount] = useState(schedule?.doseAmount ?? '');
  const [doseUnit, setDoseUnit] = useState(schedule?.doseUnit ?? '');
  const [scheduleKind, setScheduleKind] = useState<ScheduleKind>(initialKind);
  const [times, setTimes] = useState(() => initialTimes(schedule, initialKind));
  const [frequency, setFrequency] = useState<string>(
    schedule?.frequency ?? (initialKind === 'single_dose' ? 'once' : 'daily'),
  );
  const [weekdays, setWeekdays] = useState<readonly number[]>(schedule?.weekdays ?? []);
  const [startDate, setStartDate] = useState(schedule?.startDate ?? '');
  const [endDate, setEndDate] = useState(schedule?.endDate ?? '');
  const [cyclicEndEnabled, setCyclicEndEnabled] = useState(Boolean(schedule?.endDate) && initialKind === 'cyclic');
  const [cycleOnDays, setCycleOnDays] = useState(String(schedule?.cyclePattern?.onDays ?? 2));
  const [cycleOffDays, setCycleOffDays] = useState(String(schedule?.cyclePattern?.offDays ?? 1));
  const savePointerClick = useRef<SavePointerClick | null>(null);
  const startDateFieldRef = useRef<CivilDateFieldHandle>(null);
  const endDateFieldRef = useRef<CivilDateFieldHandle>(null);
  const [startDateValid, setStartDateValid] = useState(() => Boolean(schedule?.startDate));
  const [endDateValid, setEndDateValid] = useState(() => Boolean(schedule?.endDate));

  const showTimes = scheduleKind !== 'as_needed';
  const showFrequency = scheduleKind !== 'single_dose' && scheduleKind !== 'as_needed';
  const showWeekdays = showFrequency && frequency === 'weekly';
  const showTemporaryEnd = scheduleKind === 'temporary';
  const showCyclicEnd = scheduleKind === 'cyclic';
  const showContinuousEndNote =
    scheduleKind === 'continuous' && schedule !== null && schedule.endDate !== null;
  const allowMultipleTimes =
    scheduleKind !== 'single_dose' || legacyMultiTimeSingleDose;
  const singleTimeOnly = scheduleKind === 'single_dose' && !legacyMultiTimeSingleDose;
  const requiresEndDate = showTemporaryEnd || (showCyclicEnd && cyclicEndEnabled);
  const formDatesValid = startDateValid && (!requiresEndDate || endDateValid);

  function changeScheduleKind(kind: ScheduleKind) {
    setScheduleKind(kind);
    if (kind === 'single_dose') {
      setFrequency('once');
      setWeekdays([]);
      setEndDate('');
      setCyclicEndEnabled(false);
      setTimes((current) => (legacyMultiTimeSingleDose ? current : [current[0] ?? '']));
    } else if (kind === 'as_needed') {
      setFrequency('daily');
      setWeekdays([]);
      setTimes([]);
      setEndDate('');
      setCyclicEndEnabled(false);
    } else if (kind === 'continuous') {
      setEndDate('');
      setCyclicEndEnabled(false);
      setTimes((current) => (current.length === 0 ? [''] : current));
    } else if (kind === 'temporary') {
      setCyclicEndEnabled(false);
      setTimes((current) => (current.length === 0 ? [''] : current));
    } else if (kind === 'cyclic') {
      setTimes((current) => (current.length === 0 ? [''] : current));
    }
  }

  function buildCommand(dates?: { startDate: string; endDate?: string | null }): RegisterScheduleCommand {
    const parsedOn = Number.parseInt(cycleOnDays, 10);
    const parsedOff = Number.parseInt(cycleOffDays, 10);
    const resolvedFrequency =
      scheduleKind === 'single_dose' ? 'once' : scheduleKind === 'as_needed' ? 'daily' : frequency;
    const effectiveStart = dates?.startDate ?? startDate;
    const effectiveEndInput = dates?.endDate ?? endDate;
    let resolvedEnd: string | null = null;
    if (scheduleKind === 'temporary') {
      resolvedEnd = effectiveEndInput;
    } else if (scheduleKind === 'cyclic' && cyclicEndEnabled) {
      resolvedEnd = effectiveEndInput || null;
    } else if (scheduleKind === 'continuous' && schedule?.endDate) {
      resolvedEnd = schedule.endDate;
    }

    return {
      productId,
      doseAmount,
      doseUnit,
      scheduleKind,
      cyclePattern:
        scheduleKind === 'cyclic'
          ? { type: 'on_off', onDays: parsedOn, offDays: parsedOff }
          : null,
      times: scheduleKind === 'as_needed' ? [] : times,
      frequency: resolvedFrequency,
      weekdays: showWeekdays ? weekdays : [],
      startDate: effectiveStart,
      endDate: resolvedEnd,
    };
  }

  return (
    <form
      className="pauta-panel pauta-stack-4 pb-32"
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        const committedStart = startDateFieldRef.current?.commit();
        if (committedStart === null) return;
        let committedEnd: string | null = endDate;
        if (showTemporaryEnd || (showCyclicEnd && cyclicEndEnabled)) {
          const end = endDateFieldRef.current?.commit();
          if (end === null) return;
          committedEnd = end;
        }
        const pointerClick = savePointerClick.current;
        savePointerClick.current = null;
        onSave(buildCommand({ startDate: committedStart, endDate: committedEnd }), pointerClick);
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
          <span className="pauta-field-label">Tipo de pauta</span>
          <select
            className="pauta-select"
            value={scheduleKind}
            onChange={(event) => changeScheduleKind(event.target.value as ScheduleKind)}
          >
            {SCHEDULE_KIND_OPTIONS.map((kind) => (
              <option value={kind} key={kind}>
                {SCHEDULE_KIND_LABELS[kind]}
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

        {showTimes ? (
          <fieldset className="space-y-3">
            <legend className="pauta-field-label mb-2">Horarios de toma</legend>
            {times.map((time, index) => (
              <div className="flex flex-wrap items-end gap-2" key={`time-${index}`}>
                <label className="pauta-field min-w-0 flex-1">
                  <span className="pauta-field-label">
                    {index === 0 ? 'Hora principal' : `Hora de toma ${index + 1}`}
                  </span>
                  <input
                    className={
                      index === 0
                        ? 'pauta-input pauta-text-hero min-h-[3.25rem] border-0 border-b border-base-content/15 bg-transparent px-0 shadow-none focus:outline-none'
                        : 'pauta-input'
                    }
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
                  {index === 0 && time ? (
                    <span className="pauta-text-support">{formatScheduleTime24(time)} (24 h)</span>
                  ) : null}
                </label>
                {times.length > 1 && allowMultipleTimes ? (
                  <button
                    type="button"
                    className="pauta-btn-secondary shrink-0"
                    onClick={() => setTimes((current) => current.filter((_, position) => position !== index))}
                  >
                    Quitar hora {index + 1}
                  </button>
                ) : null}
              </div>
            ))}

            {allowMultipleTimes && !singleTimeOnly ? (
              <button
                type="button"
                className="pauta-btn-secondary w-full"
                onClick={() => setTimes((current) => [...current, ''])}
              >
                Añadir horario
              </button>
            ) : null}
          </fieldset>
        ) : (
          <p className="pauta-text-support">Las tomas se registran manualmente cuando las necesites.</p>
        )}

        {scheduleKind === 'cyclic' ? (
          <fieldset className="grid grid-cols-2 gap-3">
            <legend className="pauta-field-label col-span-2 mb-1">Ciclo (días activos / descanso)</legend>
            <label className="pauta-field">
              <span className="pauta-field-label">Días de toma</span>
              <input
                className="pauta-input"
                required
                inputMode="numeric"
                min={1}
                value={cycleOnDays}
                onChange={(event) => setCycleOnDays(event.target.value)}
              />
            </label>
            <label className="pauta-field">
              <span className="pauta-field-label">Días de descanso</span>
              <input
                className="pauta-input"
                required
                inputMode="numeric"
                min={1}
                value={cycleOffDays}
                onChange={(event) => setCycleOffDays(event.target.value)}
              />
            </label>
          </fieldset>
        ) : null}

        {showFrequency ? (
          <label className="pauta-field">
            <span className="pauta-field-label">Frecuencia</span>
            <select
              className="pauta-select"
              value={frequency}
              onChange={(event) => {
                const value = event.target.value;
                setFrequency(value);
                if (value !== 'weekly') setWeekdays([]);
              }}
            >
              {Object.entries(FREQUENCY_LABELS)
                .filter(([value]) => value !== 'once')
                .map(([value, label]) => (
                  <option value={value} key={value}>
                    {label}
                  </option>
                ))}
            </select>
          </label>
        ) : null}

        {showWeekdays ? (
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
            {scheduleKind === 'single_dose' ? 'Fecha de toma' : 'Fecha de inicio'}
          </span>
          <CivilDateField
            ref={startDateFieldRef}
            value={startDate}
            onChange={setStartDate}
            onValidityChange={setStartDateValid}
            required
            disabled={saving}
          />
        </label>

        {showTemporaryEnd ? (
          <label className="pauta-field">
            <span className="pauta-field-label">Fecha de finalización</span>
            <CivilDateField
              ref={endDateFieldRef}
              value={endDate}
              onChange={setEndDate}
              onValidityChange={setEndDateValid}
              required
              disabled={saving}
            />
          </label>
        ) : null}

        {showCyclicEnd ? (
          <>
            <label className="flex min-h-12 items-center gap-2 pauta-text-body">
              <input
                type="checkbox"
                className="checkbox checkbox-primary rounded-[var(--radius-pauta)]"
                checked={cyclicEndEnabled}
                onChange={(event) => {
                  setCyclicEndEnabled(event.target.checked);
                  if (!event.target.checked) setEndDate('');
                }}
              />
              Limitar con fecha de fin
            </label>
            {cyclicEndEnabled ? (
              <label className="pauta-field">
                <span className="pauta-field-label">Fecha de finalización</span>
                <CivilDateField
                  ref={endDateFieldRef}
                  value={endDate}
                  onChange={setEndDate}
                  onValidityChange={setEndDateValid}
                  required
                  disabled={saving}
                />
              </label>
            ) : null}
          </>
        ) : null}

        {showContinuousEndNote ? (
          <p className="pauta-text-support">
            Finalizada el {formatScheduleDateLong(schedule!.endDate!)}. Para cambiar la fecha de fin, usa «Finalizar pauta» desde el listado si aún está activa.
          </p>
        ) : null}

        {scheduleKind === 'continuous' && schedule === null ? (
          <p className="pauta-text-support">Las pautas crónicas no llevan fecha de fin al crearlas.</p>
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
            disabled={saving || !formDatesValid}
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