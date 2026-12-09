import type { Product } from '../../domain/products/product.js';

export type ProductView = {
  id: string;
  name: string;
  productType: Product['productType'];
  presentation: string;
  concentration: string | null;
  notes: string | null;
  active: boolean;
};

export function toProductView(product: Product): ProductView {
  return {
    id: product.id,
    name: product.name,
    productType: product.productType,
    presentation: product.presentation,
    concentration: product.concentration,
    notes: product.notes,
    active: product.active,
  };
}