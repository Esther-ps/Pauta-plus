import { isConsentGranted } from '../../domain/consent/consent-record.js';
import { consentRequired } from '../../domain/errors/catalog.js';
import { createProduct, type ProductFieldInput } from '../../domain/products/product.js';
import { technicalUnexpected, type Result } from '../result.js';
import type { RegisterProductDeps } from './register-product-deps.js';
import { toProductView, type ProductView } from './product-view.js';

export type RegisterProductCommand = ProductFieldInput;

export async function registerProduct(
  deps: RegisterProductDeps,
  command: RegisterProductCommand,
): Promise<Result<ProductView>> {
  let currentConsent;
  try {
    currentConsent = await deps.consent.findCurrent();
  } catch {
    return technicalUnexpected();
  }

  if (!isConsentGranted(currentConsent)) {
    return { ok: false, ...consentRequired() };
  }

  const id = deps.ids.next();
  const product = createProduct(id, command);
  if ('kind' in product) {
    return { ok: false, kind: product.kind, code: product.code };
  }

  try {
    await deps.products.save(product);
  } catch {
    return technicalUnexpected();
  }

  return { ok: true, value: toProductView(product) };
}