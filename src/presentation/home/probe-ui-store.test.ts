import { beforeEach, describe, expect, it } from 'vitest';
import { useProbeUiStore } from './probe-ui-store.js';

describe('probe-ui-store', () => {
  beforeEach(() => {
    useProbeUiStore.getState().reset();
  });

  it('arranca en estado idle', () => {
    expect(useProbeUiStore.getState().status).toBe('idle');
    expect(useProbeUiStore.getState().errorCode).toBeNull();
  });
});