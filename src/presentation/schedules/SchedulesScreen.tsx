import { useEffect, useRef, useState } from 'react';
import type { MouseEvent } from 'react';
import type { ProductView } from '../../application/products/product-view.js';
import type { Result } from '../../application/result.js';
import type { EditScheduleCommand } from '../../application/schedules/edit-schedule.js';
import type { FinalizeScheduleCommand } from '../../application/schedules/finalize-schedule.js';
import type { RegisterScheduleCommand } from '../../application/schedules/register-schedule.js';
import type { ScheduleView } from '../../application/schedules/schedule-view.js';
import { RowActionsMenu } from '../ui/RowActionsMenu.js';
import { ScheduleForm } from './ScheduleForm.js';
import type { SavePointerClick } from './ScheduleForm.js';
import {
  formatScheduleDate,
  FREQUENCY_LABELS,
  scheduleKindLabel,
  scheduleMessageForCode,
  WEEKDAYS,
} from './schedule-content.js';
import { FinalizeScheduleDialog } from './FinalizeScheduleDialog.js';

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
  onFinalizeSchedule?: (command: FinalizeScheduleCommand) => Promise<Result<ScheduleView>>;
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
  onFinalize?: () => void;
  onDelete: () => void;
};

function ScheduleCard({ schedule, disabled, onEdit, onTogglePause, onFinalize, onDelete }: ScheduleCardProps) {
  const paused = schedule.status === 'paused';
  const weekdays = WEEKDAYS.filter(({ value }) => schedule.weekdays.includes(value));
  const typeLabel = schedule.productType === 'medication' ? 'Medicamento' : 'Suplemento';
  const statusLabel = paused ? 'Pausada' : 'Activa';
  const frequencyLine = [
    scheduleKindLabel(schedule.scheduleKind),
    schedule.scheduleKind !== 'as_needed' ? FREQUENCY_LABELS[schedule.frequency] : null,
    weekdays.length > 0 ? weekdays.map(({ label }) => label).join(', ') : null,
    schedule.frequency === 'once'
      ? formatScheduleDate(schedule.startDate)
      : schedule.endDate
        ? `Hasta ${formatScheduleDate(schedule.endDate)}`
        : null,
  ]
    .filter(Boolean)
    .join(' · ');

  return (
    <article className="pauta-ticket">
      <div className="pauta-ticket-main">
        <div className="min-w-0 flex-1 space-y-1">
          <p className="pauta-text-name wrap-anywhere">{schedule.productName}</p>
          <p className="pauta-text-support">
            {typeLabel}
            {!schedule.productActive ? ` · Inactivo` : ''}
            {` · ${statusLabel}`}
          </p>
          <p className="pauta-text-support wrap-anywhere">
            {schedule.times.join(', ')}
            {frequencyLine ? ` · ${frequencyLine}` : ''}
          </p>
        </div>
        <RowActionsMenu
          items={[
            { id: 'edit', label: 'Editar', onSelect: onEdit, disabled },
            {
              id: 'pause',
              label: paused ? 'Reanudar' : 'Pausar',
              onSelect: onTogglePause,
              disabled,
            },
            ...(onFinalize
              ? [{
                id: 'finalize',
                label: 'Finalizar pauta',
                onSelect: onFinalize,
                disabled,
              }]
              : []),
            {
              id: 'delete',
              label: 'Eliminar',
              tone: 'danger',
              onSelect: onDelete,
              disabled,
            },
          ]}
        />
      </div>
      <div className="pauta-ticket-stub" aria-label={`${schedule.doseAmount} ${schedule.doseUnit}`}>
        <span className="pauta-ticket-amount wrap-anywhere text-center">{schedule.doseAmount}</span>
        <span className="pauta-ticket-unit text-center">{schedule.doseUnit}</span>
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
  onFinalizeSchedule,
  onBack,
}: SchedulesScreenProps) {
  const [list, setList] = useState<ScheduleListState>({ kind: 'loading' });
  const [attempt, setAttempt] = useState(0);
  const [form, setForm] = useState<{ schedule: ScheduleView | null } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [finalizeTarget, setFinalizeTarget] = useState<ScheduleView | null>(null);
  const [finalizeFieldError, setFinalizeFieldError] = useState<string | null>(null);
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

  function civilToday(): string {
    const now = new Date();
    return `${String(now.getFullYear()).padStart(4, '0')}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  }

  function openFinalizeSchedule(schedule: ScheduleView) {
    if (!onFinalizeSchedule) return;
    setError(null);
    setFinalizeFieldError(null);
    setFinalizeTarget(schedule);
  }

  function confirmFinalizeSchedule(endDate: string) {
    if (!onFinalizeSchedule || !finalizeTarget) return;
    if (compareEndBeforeToday(endDate)) {
      setFinalizeFieldError('La fecha de fin debe ser hoy o una fecha posterior.');
      return;
    }
    void runMutation(
      () => onFinalizeSchedule({ id: finalizeTarget.id, endDate }),
      (updated) => {
        replaceSchedule(updated);
        setFinalizeTarget(null);
        setFinalizeFieldError(null);
      },
      'No se pudo finalizar la pauta.',
    );
  }

  function compareEndBeforeToday(endDate: string): boolean {
    return endDate.localeCompare(civilToday()) < 0;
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

        {list.kind === 'loading' ? (
          <p className="pauta-text-canvas" role="status">
            Cargando pautas…
          </p>
        ) : null}
        {list.kind === 'failed' ? (
          <div className="space-y-2">
            <p className="text-sm text-error" role="alert">{list.message}</p>
            <button type="button" className="pauta-btn-secondary w-full" onClick={() => {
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
              <p className="pauta-text-canvas">Para añadir una pauta, registra un medicamento o suplemento activo en el catálogo.</p>
            ) : null}
            {error ? (
              <p className="pauta-text-canvas text-error" role="alert">
                {error}
              </p>
            ) : null}
            {list.schedules.length === 0 ? (
              <p className="pauta-text-canvas">Todavía no hay pautas registradas.</p>
            ) : (
              <ul className="pauta-ticket-list">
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
                      onFinalize={
                        onFinalizeSchedule &&
                          schedule.scheduleKind === 'continuous' &&
                          schedule.status === 'active' &&
                          schedule.endDate === null
                          ? () => openFinalizeSchedule(schedule)
                          : undefined
                      }
                      onDelete={() => deleteSchedule(schedule.id)}
                    />
                  </li>
                ))}
              </ul>
            )}
          </>
        ) : null}
      </div>
      <FinalizeScheduleDialog
        open={finalizeTarget !== null}
        busy={busy}
        initialEndIso={civilToday()}
        minEndIso={civilToday()}
        fieldError={finalizeFieldError}
        onCancel={() => {
          if (busy) return;
          setFinalizeTarget(null);
          setFinalizeFieldError(null);
        }}
        onConfirm={confirmFinalizeSchedule}
      />
    </main>
  );
}
