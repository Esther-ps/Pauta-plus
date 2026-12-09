import type { ProductRepository } from '../../domain/products/product-repository.js';
import { technicalUnexpected, type Result } from '../result.js';
import { toProductView, type ProductView } from './product-view.js';

export type FindProductsDeps = {
  products: ProductRepository;
};

function compareProducts(a: ProductView, b: ProductView): number {
  const byName = a.name.localeCompare(b.name, 'es');
  if (byName !== 0) {
    return byName;
  }
  return a.id.localeCompare(b.id);
}

export async function findProducts(
  deps: FindProductsDeps,
): Promise<Result<ProductView[]>> {
  let rows;
  try {
    rows = await deps.products.findAll();
  } catch {
    return technicalUnexpected();
  }

  const views = rows.map(toProductView).sort(compareProducts);
  return { ok: true, value: views };
}