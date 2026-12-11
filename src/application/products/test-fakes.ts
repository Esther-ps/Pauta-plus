import type { ConsentRecord } from '../../domain/consent/consent-record.js';
import type { ConsentRepository } from '../../domain/consent/consent-repository.js';
import type { LocalDataWiper } from '../../domain/local-data/local-data-wiper.js';
import type { Product } from '../../domain/products/product.js';
import type { ProductRepository } from '../../domain/products/product-repository.js';

export function createFakeProductRepository(
  initial: Product[] = [],
): ProductRepository & { items: Product[] } {
  const items = [...initial];

  return {
    items,
    async save(product) {
      const index = items.findIndex((row) => row.id === product.id);
      if (index >= 0) {
        items[index] = product;
      } else {
        items.push(product);
      }
    },
    async findAll() {
      return [...items];
    },
    async findById(id) {
      return items.find((row) => row.id === id) ?? null;
    },
    async findByCimaNregistro(nregistro) {
      return items.find((row) => row.cimaNregistro === nregistro) ?? null;
    },
    async deleteById(id) {
      const index = items.findIndex((row) => row.id === id);
      if (index >= 0) {
        items.splice(index, 1);
      }
    },
  };
}

export function createFakeConsentRepository(
  initial: ConsentRecord | null = null,
): ConsentRepository & { current: ConsentRecord | null } {
  return {
    current: initial,
    async save(record) {
      this.current = record;
    },
    async findCurrent() {
      return this.current;
    },
  };
}

export function createFakeWiper(
  onWipe?: () => void,
): LocalDataWiper & { wiped: boolean } {
  return {
    wiped: false,
    async wipeAll() {
      this.wiped = true;
      onWipe?.();
    },
  };
}

export function grantedConsent(purposeVersion = 'v1'): ConsentRecord {
  return {
    grantedAt: '2026-01-01T00:00:00.000Z',
    purposeVersion,
    withdrawnAt: null,
  };
}