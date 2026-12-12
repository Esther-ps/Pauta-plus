import type { ConsentRecord } from '../../domain/consent/consent-record.js';
import type { ConsentRepository } from '../../domain/consent/consent-repository.js';
import type { LocalDataWiper } from '../../domain/local-data/local-data-wiper.js';
import type { IntakeOccurrenceKey } from '../../domain/intakes/intake.js';
import type { ReminderPostponement } from '../../domain/notifications/reminder-postponement.js';
import type { ReminderPostponementRepository } from '../../domain/notifications/reminder-postponement-repository.js';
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

export function createFakePostponementRepository(
  initial: ReminderPostponement[] = [],
): ReminderPostponementRepository & { items: ReminderPostponement[] } {
  const items = [...initial];
  const keyOf = (occurrence: IntakeOccurrenceKey) =>
    `${occurrence.scheduleId}/${occurrence.plannedDate}/${occurrence.plannedTime}`;

  return {
    items,
    async findAll() {
      return [...items];
    },
    async findAllActive(now) {
      const threshold = now.toISOString();
      return items.filter((item) => item.postponedUntil > threshold);
    },
    async findByOccurrence(occurrence) {
      return items.find((item) => keyOf(item) === keyOf(occurrence)) ?? null;
    },
    async save(postponement) {
      const index = items.findIndex((item) => keyOf(item) === keyOf(postponement));
      if (index >= 0) items[index] = postponement;
      else items.push(postponement);
    },
    async deleteByOccurrence(occurrence) {
      const index = items.findIndex((item) => keyOf(item) === keyOf(occurrence));
      if (index >= 0) items.splice(index, 1);
    },
    async deleteAll() {
      items.length = 0;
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