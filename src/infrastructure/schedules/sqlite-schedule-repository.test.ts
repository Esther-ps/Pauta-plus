import { describe, expect, it } from 'vitest';
import { findConsentStatus } from '../../application/consent/find-consent-status.js';
import { grantConsent } from '../../application/consent/grant-consent.js';
import { PRIVACY_PURPOSE_VERSION } from '../../application/consent/privacy-purpose.js';
import { grantedConsent } from '../../application/products/test-fakes.js';
import type { Product } from '../../domain/products/product.js';
import type { Schedule } from '../../domain/schedules/schedule.js';
import { createSqlJsExecutor } from '../../platform/sqlite/sqljs-sqlite-executor.js';
import { createSqliteConsentRepository } from '../consent/sqlite-consent-repository.js';
import { createSqliteLocalDataWiper } from '../local-data/sqlite-local-data-wiper.js';
import { createSqliteProductRepository } from '../products/sqlite-product-repository.js';
import { migrateUserSchema } from '../sqlite/migrate-user-schema.js';
import { createSqliteScheduleRepository } from './sqlite-schedule-repository.js';

const medication: Product = {
  id: 'medication',
  name: 'Medicamento ficticio',
  productType: 'medication',
  presentation: 'Comprimido',
  concentration: null,
  notes: null,
  cimaNregistro: null,
  active: true,
};

const supplement: Product = {
  ...medication,
  id: 'supplement',
  name: 'Suplemento ficticio',
  productType: 'supplement',
};

const weekly: Schedule = {
  id: 'weekly',
  productId: medication.id,
  doseAmount: '0.125',
  doseUnit: 'unidad de prueba',
  scheduleKind: 'temporary',
  cyclePattern: null,
  times: ['08:15', '19:30'],
  frequency: 'weekly',
  weekdays: [1, 4, 7],
  startDate: '2026-03-29',
  endDate: '2026-10-25',
  status: 'paused',
};

const once: Schedule = {
  ...weekly,
  id: 'once',
  productId: supplement.id,
  scheduleKind: 'single_dose',
  frequency: 'once',
  weekdays: [],
  endDate: null,
  status: 'active',
};

describe('sqlite schedule repository', () => {
  it('migra una base anterior y recupera las pautas y el catálogo tras exportar y reabrir', async () => {
    const previousConsent = grantedConsent('privacy-v1');
    const previous = await createSqlJsExecutor();
    let previousSnapshot: Uint8Array;
    try {
      await previous.executor.execute(`
        CREATE TABLE products (
          id TEXT PRIMARY KEY NOT NULL, name TEXT NOT NULL, product_type TEXT NOT NULL,
          presentation TEXT NOT NULL, concentration TEXT, notes TEXT, active INTEGER NOT NULL
        );
      `);
      await previous.executor.execute(`
        CREATE TABLE consent_state (
          single_key INTEGER PRIMARY KEY CHECK (single_key = 1), granted_at TEXT NOT NULL,
          purpose_version TEXT NOT NULL, withdrawn_at TEXT
        );
      `);
      await previous.executor.execute(
        `INSERT INTO products (
          id, name, product_type, presentation, concentration, notes, active
        ) VALUES (?, ?, ?, ?, ?, ?, ?), (?, ?, ?, ?, ?, ?, ?);`,
        [
          medication.id, medication.name, medication.productType, medication.presentation, null, null, 1,
          supplement.id, supplement.name, supplement.productType, supplement.presentation, null, null, 1,
        ],
      );
      await createSqliteConsentRepository(previous.executor).save(previousConsent);
      previousSnapshot = previous.exportDatabase();
    } finally {
      previous.close();
    }

    const migrated = await createSqlJsExecutor(previousSnapshot);
    let migratedSnapshot: Uint8Array;
    try {
      await migrateUserSchema(migrated.executor);
      const schedules = createSqliteScheduleRepository(migrated.executor);
      expect(await schedules.findAll()).toEqual([]);
      await schedules.save(weekly);
      await schedules.save(once);
      await migrateUserSchema(migrated.executor);
      migratedSnapshot = migrated.exportDatabase();
    } finally {
      migrated.close();
    }

    const reopened = await createSqlJsExecutor(migratedSnapshot);
    try {
      await migrateUserSchema(reopened.executor);
      const schedules = createSqliteScheduleRepository(reopened.executor);
      const products = createSqliteProductRepository(reopened.executor);
      expect(await schedules.findAll()).toHaveLength(2);
      expect(await schedules.findById(weekly.id)).toEqual(weekly);
      expect(await schedules.findById(once.id)).toEqual(once);
      expect(await products.findById(medication.id)).toEqual(medication);
      expect(await products.findById(supplement.id)).toEqual(supplement);
      const consent = createSqliteConsentRepository(reopened.executor);
      expect(await consent.findCurrent()).toEqual(previousConsent);
      expect(await findConsentStatus({ consent })).toMatchObject({
        ok: true, value: { granted: false, purposeVersion: 'privacy-v1' },
      });

      const renewedAt = new Date('2026-12-10T12:00:00Z');
      expect(await grantConsent({ consent, clock: () => renewedAt }, { purposeVersion: PRIVACY_PURPOSE_VERSION }))
        .toMatchObject({ ok: true, value: { granted: true, grantedAt: renewedAt.toISOString() } });
      expect(await consent.findCurrent()).toEqual({
        purposeVersion: PRIVACY_PURPOSE_VERSION, grantedAt: renewedAt.toISOString(), withdrawnAt: null,
      });
      expect(await schedules.findAll()).toHaveLength(2);
    } finally {
      reopened.close();
    }
  });

  it('mantiene la pauta de un producto inactivo y acota cada borrado al dato elegido', async () => {
    const handle = await createSqlJsExecutor();
    try {
      await migrateUserSchema(handle.executor);
      const products = createSqliteProductRepository(handle.executor);
      const schedules = createSqliteScheduleRepository(handle.executor);
      await products.save(medication);
      await products.save(supplement);
      await schedules.save(weekly);
      await schedules.save(once);
      await products.save({ ...medication, active: false });
      expect(await schedules.findById(weekly.id)).toEqual(weekly);

      const edited: Schedule = { ...weekly, doseAmount: '0.5', status: 'active' };
      await schedules.save(edited);
      expect(await schedules.findById(weekly.id)).toEqual(edited);
      const creation = await schedules.save({ ...weekly, id: 'inactive-product' })
        .then(() => 'saved', () => 'rejected');
      expect(creation).toBe('rejected');

      await products.deleteById(medication.id);
      expect(await schedules.findAll()).toEqual([once]);
      await schedules.deleteById(once.id);
      expect(await schedules.findAll()).toEqual([]);
      expect(await products.findAll()).toEqual([supplement]);
    } finally {
      handle.close();
    }
  });

  it('mantiene el borrado de pautas, catálogo y consentimiento al reabrir', async () => {
    const handle = await createSqlJsExecutor();
    let snapshot: Uint8Array;
    try {
      await migrateUserSchema(handle.executor);
      await createSqliteProductRepository(handle.executor).save(medication);
      await createSqliteConsentRepository(handle.executor).save(grantedConsent());
      await createSqliteScheduleRepository(handle.executor).save(weekly);
      await createSqliteLocalDataWiper(handle.executor).wipeAll();
      snapshot = handle.exportDatabase();
    } finally {
      handle.close();
    }

    const reopened = await createSqlJsExecutor(snapshot);
    try {
      await migrateUserSchema(reopened.executor);
      expect(await createSqliteScheduleRepository(reopened.executor).findAll()).toEqual([]);
      expect(await createSqliteProductRepository(reopened.executor).findAll()).toEqual([]);
      expect(await createSqliteConsentRepository(reopened.executor).findCurrent()).toBeNull();
    } finally {
      reopened.close();
    }
  });
});
