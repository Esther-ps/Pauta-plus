import { create } from 'zustand';

type ProductsUiState = {
  operationInFlight: boolean;
  operationGeneration: number;
  beginOperation: () => number | null;
  endOperation: (generation: number) => void;
};

export const useProductsUiStore = create<ProductsUiState>((set, get) => ({
  operationInFlight: false,
  operationGeneration: 0,
  beginOperation: () => {
    if (get().operationInFlight) {
      return null;
    }
    const generation = get().operationGeneration + 1;
    set({ operationInFlight: true, operationGeneration: generation });
    return generation;
  },
  endOperation: (generation) => {
    if (generation !== get().operationGeneration) {
      return;
    }
    set({ operationInFlight: false });
  },
}));