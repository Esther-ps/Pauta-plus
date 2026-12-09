import { productNotFound } from '../../domain/errors/catalog.js';
import {
  editProductFields,
  type ProductFieldInput,
} from '../../domain/products/product.js';
import type { ProductRepository } from '../../domain/products/product-repository.js';
import { technicalUnexpected, type Result } from '../result.js';
import { toProductView, type ProductView } from './product-view.js';

export type EditProductDeps = {
  products: ProductRepository;
};

export type EditProductCommand = ProductFieldInput & {
  id: string;
};

export async function editProduct(
  deps: EditProductDeps,
  command: EditProductCommand,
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

  const { id: _id, ...fields } = command;
  const updated = editProductFields(existing, fields);
  if ('kind' in updated) {
    return { ok: false, kind: updated.kind, code: updated.code };
  }

  try {
    await deps.products.save(updated);
  } catch {
    return technicalUnexpected();
  }

  return { ok: true, value: toProductView(updated) };
}