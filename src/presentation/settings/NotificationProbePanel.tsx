import type { Result } from '../../application/result.js';
import type { ProbeAction } from '../home/HomeScreen.js';
import {
  CANCEL_PROBE_ACTION_LABEL,
  SCHEDULE_PROBE_ACTION_LABEL,
} from '../home/home-content.js';
import {
  PROBE_STATUS_MESSAGES,
  probeMessageForCode,
} from '../home/probe-messages.js';
import { useProbeUiStore } from '../home/probe-ui-store.js';

type NotificationProbePanelProps = {
  onScheduleProbe: ProbeAction;
  onCancelProbe: ProbeAction;
};

function statusMessage(status: ReturnType<typeof useProbeUiStore.getState>['status'], errorCode: string | null): string {
  if (status === 'failed' && errorCode) {
    return probeMessageForCode(errorCode);
  }
  return PROBE_STATUS_MESSAGES[status];
}

export function NotificationProbePanel({ onScheduleProbe, onCancelProbe }: NotificationProbePanelProps) {
  const status = useProbeUiStore((state) => state.status);
  const errorCode = useProbeUiStore((state) => state.errorCode);
  const actionInFlight = useProbeUiStore((state) => state.actionInFlight);
  const setScheduled = useProbeUiStore((state) => state.setScheduled);
  const setCancelled = useProbeUiStore((state) => state.setCancelled);
  const setFailed = useProbeUiStore((state) => state.setFailed);
  const beginOperation = useProbeUiStore((state) => state.beginOperation);
  const endOperation = useProbeUiStore((state) => state.endOperation);

  async function runProbeAction(action: ProbeAction, onSuccess: (generation: number) => void): Promise<void> {
    const generation = beginOperation();
    if (generation === null) return;
    try {
      const result: Result<{ id: number }> = await action();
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
    feedbackTone === 'error' ? 'text-error' : feedbackTone === 'success' ? 'text-success' : 'text-base-content/80';

  return (
    <details className="rounded-box border border-dashed border-base-300 bg-base-200/60 p-3">
      <summary className="cursor-pointer text-sm font-semibold">Herramientas técnicas (prueba de notificación)</summary>
      <div className="mt-3 flex flex-col gap-2">
        <button
          type="button"
          className="btn btn-outline btn-secondary btn-sm"
          disabled={actionInFlight}
          aria-busy={actionInFlight}
          onClick={() => void runProbeAction(onScheduleProbe, setScheduled)}
        >
          {SCHEDULE_PROBE_ACTION_LABEL}
        </button>
        <button
          type="button"
          className="btn btn-ghost btn-sm"
          disabled={actionInFlight}
          aria-busy={actionInFlight}
          onClick={() => void runProbeAction(onCancelProbe, setCancelled)}
        >
          {CANCEL_PROBE_ACTION_LABEL}
        </button>
        {feedback ? (
          <p className={`text-sm ${feedbackClass}`} role={feedbackTone === 'error' ? 'alert' : 'status'}>
            {feedback}
          </p>
        ) : null}
      </div>
    </details>
  );
}