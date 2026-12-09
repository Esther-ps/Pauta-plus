import { describe, expect, it, beforeEach } from 'vitest';
import { useProductsUiStore } from './products-ui-store.js';

describe('useProductsUiStore', () => {
  beforeEach(() => {
    useProductsUiStore.setState({ operationInFlight: false, operationGeneration: 0 });
  });

  it('no abre una segunda operación mientras hay una en curso', () => {
    const first = useProductsUiStore.getState().beginOperation();
    const second = useProductsUiStore.getState().beginOperation();

    expect(first).toBe(1);
    expect(second).toBeNull();
    expect(useProductsUiStore.getState().operationInFlight).toBe(true);
  });
});