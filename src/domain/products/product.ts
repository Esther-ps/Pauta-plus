import {
  productNameMissing,
  productPresentationMissing,
  productTypeInvalid,
} from '../errors/catalog.js';
import type { DomainError } from '../errors/domain-error.js';

export type ProductType = 'medication' | 'supplement';

export type Product = {
  id: string;
  name: string;
  productType: ProductType;
  presentation: string;
  concentration: string | null;
  notes: string | null;
  active: boolean;
};

export type ProductFieldInput = {
  name: string;
  productType: string;
  presentation: string;
  concentration?: string | null;
  notes?: string | null;
};

function trimOptional(value: string | null | undefined): string | null {
  if (value == null) {
    return null;
  }
  const trimmed = value.trim();
  return trimmed.length === 0 ? null : trimmed;
}

function isDomainError(value: unknown): value is DomainError {
  return typeof value === 'object' && value !== null && 'kind' in value;
}

function parseProductType(value: string): ProductType | DomainError {
  if (value === 'medication' || value === 'supplement') {
    return value;
  }
  return productTypeInvalid();
}

function validatedFields(
  input: ProductFieldInput,
): Omit<Product, 'id' | 'active'> | DomainError {
  const name = input.name.trim();
  const presentation = input.presentation.trim();
  const productTypeResult = parseProductType(input.productType);

  if (isDomainError(productTypeResult)) {
    return productTypeResult;
  }
  if (name.length === 0) {
    return productNameMissing();
  }
  if (presentation.length === 0) {
    return productPresentationMissing();
  }

  return {
    name,
    productType: productTypeResult,
    presentation,
    concentration: trimOptional(input.concentration),
    notes: trimOptional(input.notes),
  };
}

export function createProduct(
  id: string,
  input: ProductFieldInput,
): Product | DomainError {
  const fields = validatedFields(input);
  if (isDomainError(fields)) {
    return fields;
  }
  return {
    id,
    ...fields,
    active: true,
  };
}

export function editProductFields(
  existing: Product,
  input: ProductFieldInput,
): Product | DomainError {
  const fields = validatedFields(input);
  if (isDomainError(fields)) {
    return fields;
  }
  return {
    id: existing.id,
    ...fields,
    active: existing.active,
  };
}

export function deactivateProduct(existing: Product): Product {
  if (!existing.active) {
    return existing;
  }
  return { ...existing, active: false };
}