import { beforeEach, describe, expect, it } from 'vitest';
import { useProbeUiStore } from './probe-ui-store.js';

describe('probe-ui-store', () => {
  beforeEach(() => {
    useProbeUiStore.getState().reset();
  });

  it('arranca en estado idle', () => {
    expect(useProbeUiStore.getState().status).toBe('idle');
    expect(useProbeUiStore.getState().errorCode).toBeNull();
    expect(useProbeUiStore.getState().actionInFlight).toBe(false);
  });

  it('serializa operaciones y descarta resultados obsoletos', () => {
    const first = useProbeUiStore.getState().beginOperation();
    const second = useProbeUiStore.getState().beginOperation();
    expect(first).toBe(1);
    expect(second).toBeNull();

    useProbeUiStore.getState().setScheduled(1);
    expect(useProbeUiStore.getState().status).toBe('scheduled');

    useProbeUiStore.getState().endOperation(1);
    const third = useProbeUiStore.getState().beginOperation();
    expect(third).toBe(2);
    useProbeUiStore.getState().setFailed(1, 'notification.missing');
    expect(useProbeUiStore.getState().status).toBe('scheduled');
  });
});