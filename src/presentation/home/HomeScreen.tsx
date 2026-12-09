import type { Result } from '../../application/result.js';
import {
  APP_NAME,
  APP_TAGLINE,
  CANCEL_PROBE_ACTION_LABEL,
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
};

function statusMessage(status: ReturnType<typeof useProbeUiStore.getState>['status'], errorCode: string | null): string {
  if (status === 'failed' && errorCode) {
    return probeMessageForCode(errorCode);
  }
  return PROBE_STATUS_MESSAGES[status];
}

export function HomeScreen({ onScheduleProbe, onCancelProbe }: HomeScreenProps) {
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

  return (
    <main className="min-h-dvh bg-base-200 flex flex-col items-center justify-center p-6">
      <div className="w-full max-w-md space-y-6 text-center">
        <header className="space-y-2">
          <h1 className="text-4xl font-bold text-primary">{APP_NAME}</h1>
          <p className="text-lg text-base-content/80">{APP_TAGLINE}</p>
        </header>

        <section className="flex flex-col gap-3" aria-label="Prueba de notificación">
          <button
            type="button"
            className="btn btn-primary"
            disabled={actionInFlight}
            aria-busy={actionInFlight}
            onClick={() => void runProbeAction(onScheduleProbe, setScheduled)}
          >
            {SCHEDULE_PROBE_ACTION_LABEL}
          </button>
          <button
            type="button"
            className="btn btn-outline"
            disabled={actionInFlight}
            aria-busy={actionInFlight}
            onClick={() => void runProbeAction(onCancelProbe, setCancelled)}
          >
            {CANCEL_PROBE_ACTION_LABEL}
          </button>
        </section>

        {feedback ? (
          <p className="text-sm text-base-content/70" role="status">
            {feedback}
          </p>
        ) : null}
      </div>
    </main>
  );
}