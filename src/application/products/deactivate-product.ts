import { productNotFound } from '../../domain/errors/catalog.js';
import { deactivateProduct } from '../../domain/products/product.js';
import type { ProductRepository } from '../../domain/products/product-repository.js';
import { technicalUnexpected, type Result } from '../result.js';
import { toProductView, type ProductView } from './product-view.js';

export type DeactivateProductDeps = {
  products: ProductRepository;
};

export async function deactivateProductUseCase(
  deps: DeactivateProductDeps,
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

  const inactive = deactivateProduct(existing);

  try {
    await deps.products.save(inactive);
  } catch {
    return technicalUnexpected();
  }

  return { ok: true, value: toProductView(inactive) };
}