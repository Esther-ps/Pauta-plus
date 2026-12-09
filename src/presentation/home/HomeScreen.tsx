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
  const setScheduled = useProbeUiStore((state) => state.setScheduled);
  const setCancelled = useProbeUiStore((state) => state.setCancelled);
  const setFailed = useProbeUiStore((state) => state.setFailed);

  async function handleSchedule(): Promise<void> {
    const result = await onScheduleProbe();
    if (result.ok) {
      setScheduled();
      return;
    }
    setFailed(result.code);
  }

  async function handleCancel(): Promise<void> {
    const result = await onCancelProbe();
    if (result.ok) {
      setCancelled();
      return;
    }
    setFailed(result.code);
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
          <button type="button" className="btn btn-primary" onClick={() => void handleSchedule()}>
            {SCHEDULE_PROBE_ACTION_LABEL}
          </button>
          <button type="button" className="btn btn-outline" onClick={() => void handleCancel()}>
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