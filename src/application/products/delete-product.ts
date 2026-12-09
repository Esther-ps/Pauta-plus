import { productNotFound } from '../../domain/errors/catalog.js';
import type { ProductRepository } from '../../domain/products/product-repository.js';
import { technicalUnexpected, type Result } from '../result.js';
import { toProductView, type ProductView } from './product-view.js';

export type DeleteProductDeps = {
  products: ProductRepository;
};

export async function deleteProduct(
  deps: DeleteProductDeps,
  command: { id: string },
): Promise<Result<ProductView>> {
  let existing;
  try {
    existing = await deps.products.findById(command.id);
  } catch {
    return technicalUnexpected();
  }

  if (existing === null) {
    return { ok: false, ...productNotFound() };
  }

  try {
    await deps.products.deleteById(command.id);
  } catch {
    return technicalUnexpected();
  }

  return { ok: true, value: toProductView(existing) };
}