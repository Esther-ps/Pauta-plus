import type { Result } from '../../application/result.js';
import {
  APP_NAME,
  APP_TAGLINE,
  CANCEL_PROBE_ACTION_LABEL,
  OPEN_PRODUCTS_LABEL,
  OPEN_VADEMECUM_LABEL,
  OPEN_SCHEDULES_LABEL,
  OPEN_SETTINGS_LABEL,
  SCHEDULE_PROBE_ACTION_LABEL,
} from './home-content.js';
import {
  PROBE_STATUS_MESSAGES,
  probeMessageForCode,
} from './probe-messages.js';
import { useProbeUiStore } from './probe-ui-store.js';

export type ProbeAction = () => Promise<Result<{ id: number }>>;

type HomeScreenProps = {
  onScheduleProbe: ProbeAction;
  onCancelProbe: ProbeAction;
  onOpenProducts?: () => void;
  onOpenVademecum?: () => void;
  onOpenIntakes?: () => void;
  onOpenSchedules?: () => void;
  onOpenSettings?: () => void;
};

function statusMessage(status: ReturnType<typeof useProbeUiStore.getState>['status'], errorCode: string | null): string {
  if (status === 'failed' && errorCode) {
    return probeMessageForCode(errorCode);
  }
  return PROBE_STATUS_MESSAGES[status];
}

export function HomeScreen({
  onScheduleProbe,
  onCancelProbe,
  onOpenProducts,
  onOpenVademecum,
  onOpenIntakes,
  onOpenSchedules,
  onOpenSettings,
}: HomeScreenProps) {
  const status = useProbeUiStore((state) => state.status);
  const errorCode = useProbeUiStore((state) => state.errorCode);
  const actionInFlight = useProbeUiStore((state) => state.actionInFlight);
  const setScheduled = useProbeUiStore((state) => state.setScheduled);
  const setCancelled = useProbeUiStore((state) => state.setCancelled);
  const setFailed = useProbeUiStore((state) => state.setFailed);
  const beginOperation = useProbeUiStore((state) => state.beginOperation);
  const endOperation = useProbeUiStore((state) => state.endOperation);

  async function runProbeAction(
    action: ProbeAction,
    onSuccess: (generation: number) => void,
  ): Promise<void> {
    const generation = beginOperation();
    if (generation === null) {
      return;
    }

    try {
      const result = await action();
      if (result.ok) {
        onSuccess(generation);
        return;
      }
      setFailed(generation, result.code);
    } finally {
      endOperation(generation);
    }
  }

  const feedback = statusMessage(status, errorCode);
  const feedbackTone =
    status === 'failed' ? 'error' : status === 'scheduled' || status === 'cancelled' ? 'success' : 'neutral';
  const feedbackClass =
    feedbackTone === 'error'
      ? 'text-error'
      : feedbackTone === 'success'
        ? 'text-success'
        : 'text-base-content/80';

  return (
    <main className="min-h-dvh bg-base-200 flex flex-col items-center justify-center p-6">
      <article className="card w-full max-w-md bg-base-100 shadow-sm border border-base-300">
        <div className="card-body items-center space-y-6 text-center">
          <header className="space-y-2">
            <h1 className="card-title text-4xl font-bold text-primary justify-center">{APP_NAME}</h1>
            <p className="text-lg text-base-content">{APP_TAGLINE}</p>
          </header>

          {(onOpenIntakes || onOpenProducts || onOpenVademecum || onOpenSchedules || onOpenSettings) && (
            <section className="flex w-full flex-col gap-3" aria-label="Navegación principal">
              {onOpenProducts ? (
                <button
                  type="button"
                  className="btn btn-primary w-full"
                  onClick={onOpenProducts}
                >
                  {OPEN_PRODUCTS_LABEL}
                </button>
              ) : null}
              {onOpenVademecum ? (
                <button
                  type="button"
                  className="btn btn-primary w-full"
                  onClick={onOpenVademecum}
                >
                  {OPEN_VADEMECUM_LABEL}
                </button>
              ) : null}
              {onOpenIntakes ? <button type="button" className="btn btn-primary w-full" onClick={onOpenIntakes}>Panel diario</button> : null}
              {onOpenSchedules ? (
                <button
                  type="button"
                  className="btn btn-primary w-full"
                  onClick={onOpenSchedules}
                >
                  {OPEN_SCHEDULES_LABEL}
                </button>
              ) : null}
              {onOpenSettings ? (
                <button
                  type="button"
                  className="btn btn-outline btn-secondary w-full"
                  onClick={onOpenSettings}
                >
                  {OPEN_SETTINGS_LABEL}
                </button>
              ) : null}
            </section>
          )}

          <section className="flex w-full flex-col gap-3" aria-label="Prueba de notificación">
            <button
              type="button"
              className="btn btn-primary w-full"
              disabled={actionInFlight}
              aria-busy={actionInFlight}
              onClick={() => void runProbeAction(onScheduleProbe, setScheduled)}
            >
              {SCHEDULE_PROBE_ACTION_LABEL}
            </button>
            <button
              type="button"
              className="btn btn-outline btn-secondary w-full"
              disabled={actionInFlight}
              aria-busy={actionInFlight}
              onClick={() => void runProbeAction(onCancelProbe, setCancelled)}
            >
              {CANCEL_PROBE_ACTION_LABEL}
            </button>
          </section>

          {feedback ? (
            <p
              className={`text-sm ${feedbackClass}`}
              role={feedbackTone === 'error' ? 'alert' : 'status'}
            >
              {feedback}
            </p>
          ) : null}
        </div>
      </article>
    </main>
  );
}
