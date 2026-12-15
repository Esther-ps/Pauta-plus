import { useEffect, useRef, useState } from 'react';
import type { MouseEvent } from 'react';
import type { ProductView } from '../../application/products/product-view.js';
import type { Result } from '../../application/result.js';
import type { EditScheduleCommand } from '../../application/schedules/edit-schedule.js';
import type { RegisterScheduleCommand } from '../../application/schedules/register-schedule.js';
import type { ScheduleView } from '../../application/schedules/schedule-view.js';
import { ScheduleForm } from './ScheduleForm.js';
import type { SavePointerClick } from './ScheduleForm.js';
import {
  formatScheduleDate,
  FREQUENCY_LABELS,
  scheduleMessageForCode,
  WEEKDAYS,
} from './schedule-content.js';

const REPEATED_TAP_INTERVAL_MS = 500;
const REPEATED_TAP_DISTANCE_PX = 12;

type ScheduleAction<T> = (command: { id: string }) => Promise<Result<T>>;

export type ScheduleActions = {
  onFindSchedules: () => Promise<Result<ScheduleView[]>>;
  onRegisterSchedule: (command: RegisterScheduleCommand) => Promise<Result<ScheduleView>>;
  onEditSchedule: (command: EditScheduleCommand) => Promise<Result<ScheduleView>>;
  onPauseSchedule: ScheduleAction<ScheduleView>;
  onResumeSchedule: ScheduleAction<ScheduleView>;
  onDeleteSchedule: ScheduleAction<void>;
};

type SchedulesScreenProps = ScheduleActions & {
  onBack?: () => void;
  onFindProducts: () => Promise<Result<ProductView[]>>;
};

type ScheduleListState =
  | { kind: 'loading' }
  | { kind: 'failed'; message: string }
  | { kind: 'loaded'; schedules: ScheduleView[]; activeProducts: ProductView[] };

type ScheduleCardProps = {
  schedule: ScheduleView;
  disabled: boolean;
  onEdit: () => void;
  onTogglePause: () => void;
  onDelete: () => void;
};

function ScheduleCard({ schedule, disabled, onEdit, onTogglePause, onDelete }: ScheduleCardProps) {
  const paused = schedule.status === 'paused';
  const weekdays = WEEKDAYS.filter(({ value }) => schedule.weekdays.includes(value));

  return (
    <article className="card border border-base-300 bg-base-100 shadow-sm">
      <div className="card-body gap-3 p-4">
        <div>
          <h2 className="card-title wrap-anywhere">{schedule.productName}</h2>
          <p>
            {schedule.productType === 'medication' ? 'Medicamento' : 'Suplemento'}
            {!schedule.productActive ? ' (inactivo)' : ''}
          </p>
        </div>
        <dl className="grid gap-2 text-sm">
          <div>
            <dt className="font-semibold">Estado de la pauta</dt>
            <dd>{paused ? 'Pausada' : 'Activa'}</dd>
          </div>
          <div>
            <dt className="font-semibold">Dosis</dt>
            <dd className="wrap-anywhere">{schedule.doseAmount} {schedule.doseUnit}</dd>
          </div>
          <div>
            <dt className="font-semibold">Horarios de toma</dt>
            <dd>{schedule.times.join(', ')}</dd>
          </div>
          <div>
            <dt className="font-semibold">Frecuencia</dt>
            <dd>{FREQUENCY_LABELS[schedule.frequency]}</dd>
            {weekdays.length > 0 ? <dd>{weekdays.map(({ label }) => label).join(', ')}</dd> : null}
          </div>
          {schedule.frequency === 'once' ? (
            <div>
              <dt className="font-semibold">Fecha de toma</dt>
              <dd>{formatScheduleDate(schedule.startDate)}</dd>
            </div>
          ) : (
            <>
              <div>
                <dt className="font-semibold">Fecha de inicio</dt>
                <dd>{formatScheduleDate(schedule.startDate)}</dd>
              </div>
              {schedule.endDate ? (
                <div>
                  <dt className="font-semibold">Fecha de finalización</dt>
                  <dd>{formatScheduleDate(schedule.endDate)}</dd>
                </div>
              ) : null}
              <div>
                <dt className="font-semibold">Duración</dt>
                <dd>{schedule.endDate ? 'Temporal' : 'Indefinida'}</dd>
              </div>
            </>
          )}
        </dl>
        <div className="flex flex-wrap gap-2">
          <button type="button" className="btn btn-outline btn-secondary" disabled={disabled} onClick={onEdit}>
            Editar
          </button>
          <button type="button" className="btn btn-outline" disabled={disabled} onClick={onTogglePause}>
            {paused ? 'Reanudar' : 'Pausar'}
          </button>
          <button type="button" className="btn btn-outline btn-error" disabled={disabled} onClick={onDelete}>
            Eliminar
          </button>
        </div>
      </div>
    </article>
  );
}

export function SchedulesScreen({
  onFindSchedules,
  onFindProducts,
  onRegisterSchedule,
  onEditSchedule,
  onPauseSchedule,
  onResumeSchedule,
  onDeleteSchedule,
  onBack,
}: SchedulesScreenProps) {
  const [list, setList] = useState<ScheduleListState>({ kind: 'loading' });
  const [attempt, setAttempt] = useState(0);
  const [form, setForm] = useState<{ schedule: ScheduleView | null } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const mutationInFlight = useRef(false);
  const lastSavePointerClick = useRef<SavePointerClick | null>(null);

  useEffect(() => {
    let active = true;
    const loadError = 'No se pudieron cargar las pautas y los productos.';
    void (async () => {
      try {
        const schedules = await onFindSchedules();
        if (!active) {
          return;
        }
        if (!schedules.ok) {
          setList({ kind: 'failed', message: scheduleMessageForCode(schedules.code, loadError) });
          return;
        }
        const products = await onFindProducts();
        if (!active) {
          return;
        }
        if (!products.ok) {
          setList({ kind: 'failed', message: scheduleMessageForCode(products.code, loadError) });
          return;
        }
        setList({
          kind: 'loaded',
          schedules: schedules.value,
          activeProducts: products.value.filter((product) => product.active),
        });
      } catch {
        if (active) {
          setList({ kind: 'failed', message: loadError });
        }
      }
    })();

    return () => {
      active = false;
    };
  }, [attempt, onFindProducts, onFindSchedules]);

  async function runMutation<T>(
    action: () => Promise<Result<T>>,
    onSuccess: (value: T) => void,
    fallback: string,
  ) {
    if (mutationInFlight.current) {
      return;
    }

    mutationInFlight.current = true;
    setBusy(true);
    setError(null);
    try {
      const result = await action();
      if (result.ok) {
        onSuccess(result.value);
      } else {
        setError(scheduleMessageForCode(result.code, fallback));
      }
    } catch {
      setError(fallback);
    } finally {
      mutationInFlight.current = false;
      setBusy(false);
    }
  }

  function updateSchedules(update: (schedules: ScheduleView[]) => ScheduleView[]) {
    setList((current) => current.kind === 'loaded'
      ? { ...current, schedules: update(current.schedules) }
      : current);
  }

  function replaceSchedule(updated: ScheduleView) {
    updateSchedules((current) => current.map((schedule) => schedule.id === updated.id ? updated : schedule));
  }

  function openForm(schedule: ScheduleView | null) {
    setError(null);
    setForm({ schedule });
  }

  function closeForm() {
    setForm(null);
    setError(null);
  }

  function saveSchedule(command: RegisterScheduleCommand, pointerClick: SavePointerClick | null) {
    const existing = form?.schedule;
    void runMutation(
      () => existing ? onEditSchedule({ ...command, id: existing.id }) : onRegisterSchedule(command),
      (saved) => {
        if (existing) {
          replaceSchedule(saved);
        } else {
          updateSchedules((current) => [...current, saved]);
        }
        lastSavePointerClick.current = pointerClick;
        closeForm();
      },
      'No se pudo guardar la pauta.',
    );
  }

  function preventSaveClickThrough(event: MouseEvent<HTMLElement>) {
    const saveClick = lastSavePointerClick.current;
    if (!saveClick) {
      return;
    }

    // The form can disappear between clicks. Touch browsers can count the next tap as a new click.
    const nearSave = Math.abs(event.clientX - saveClick.clientX) <= REPEATED_TAP_DISTANCE_PX
      && Math.abs(event.clientY - saveClick.clientY) <= REPEATED_TAP_DISTANCE_PX;
    const repeated = event.detail > 1 || event.timeStamp - saveClick.timeStamp <= REPEATED_TAP_INTERVAL_MS;
    if (event.detail > 0 && nearSave && repeated) {
      event.preventDefault();
      event.stopPropagation();
      return;
    }

    lastSavePointerClick.current = null;
  }

  function deleteSchedule(id: string) {
    if (globalThis.confirm?.('¿Eliminar esta pauta del dispositivo?')) {
      void runMutation(
        () => onDeleteSchedule({ id }),
        () => updateSchedules((current) => current.filter((schedule) => schedule.id !== id)),
        'No se pudo eliminar la pauta.',
      );
    }
  }

  return (
    <main className="w-full min-h-0 bg-base-200" onClickCapture={preventSaveClickThrough}>
      <div className="pauta-page flex flex-col gap-4">
        <header className="space-y-2">
          {onBack ? (
            <button type="button" className="pauta-btn-ghost -ml-2 w-fit" disabled={busy} onClick={onBack}>
              Volver a medicación
            </button>
          ) : null}
          <div className="pauta-screen-header">
            <h1 className="pauta-text-screen-title">Pautas</h1>
            <p className="pauta-text-support mt-2">
              Las pautas que registres se guardan solo en este dispositivo.
            </p>
          </div>
        </header>

        {list.kind === 'loading' ? <p role="status">Cargando pautas…</p> : null}
        {list.kind === 'failed' ? (
          <div className="space-y-2">
            <p className="text-sm text-error" role="alert">{list.message}</p>
            <button type="button" className="btn btn-outline" onClick={() => {
              setList({ kind: 'loading' });
              setAttempt((current) => current + 1);
            }}>
              Reintentar
            </button>
          </div>
        ) : null}
        {list.kind === 'loaded' && form ? (
          <ScheduleForm
            products={list.activeProducts}
            schedule={form.schedule}
            saving={busy}
            error={error}
            onSave={saveSchedule}
            onCancel={closeForm}
          />
        ) : null}
        {list.kind === 'loaded' && !form ? (
          <>
            <button
              type="button"
              className="pauta-btn-primary w-full"
              disabled={busy || list.activeProducts.length === 0}
              onClick={() => openForm(null)}
            >
              Añadir pauta
            </button>
            {list.activeProducts.length === 0 ? (
              <p className="text-sm">Para añadir una pauta, registra un medicamento o suplemento activo en el catálogo.</p>
            ) : null}
            {error ? <p className="text-sm text-error" role="alert">{error}</p> : null}
            {list.schedules.length === 0 ? <p>Todavía no hay pautas registradas.</p> : (
              <ul className="space-y-3">
                {list.schedules.map((schedule) => (
                  <li key={schedule.id}>
                    <ScheduleCard
                      schedule={schedule}
                      disabled={busy}
                      onEdit={() => openForm(schedule)}
                      onTogglePause={() => {
                        const paused = schedule.status === 'paused';
                        const action = paused ? onResumeSchedule : onPauseSchedule;
                        void runMutation(
                          () => action({ id: schedule.id }),
                          replaceSchedule,
                          paused ? 'No se pudo reanudar la pauta.' : 'No se pudo pausar la pauta.',
                        );
                      }}
                      onDelete={() => deleteSchedule(schedule.id)}
                    />
                  </li>
                ))}
              </ul>
            )}
          </>
        ) : null}
      </div>
    </main>
  );
}
