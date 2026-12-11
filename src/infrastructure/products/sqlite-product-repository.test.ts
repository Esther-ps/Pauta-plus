import { describe, expect, it } from 'vitest';
import { createProduct } from '../../domain/products/product.js';
import { createSqliteConsentRepository } from '../consent/sqlite-consent-repository.js';
import { createSqliteLocalDataWiper } from '../local-data/sqlite-local-data-wiper.js';
import { migrateUserSchema } from '../sqlite/migrate-user-schema.js';
import { createSqlJsExecutor } from '../../platform/sqlite/sqljs-sqlite-executor.js';
import { createSqliteProductRepository } from './sqlite-product-repository.js';
import { grantedConsent } from '../../application/products/test-fakes.js';
import { wipeLocalData } from '../../application/local-data/wipe-local-data.js';
import { deleteProduct } from '../../application/products/delete-product.js';

describe('sqlite product repository', () => {
  it('lee lo guardado en una segunda apertura del mismo motor', async () => {
    const first = await createSqlJsExecutor();
    await migrateUserSchema(first.executor);
    const repo1 = createSqliteProductRepository(first.executor);

    const product = createProduct('persist-1', {
      name: 'Magnesio',
      productType: 'supplement',
      presentation: 'Polvo',
    });
    if (typeof product === 'object' && 'kind' in product) {
      throw new Error('expected product');
    }
    await repo1.save(product);

    const snapshot = first.exportDatabase();
    first.close();

    const second = await createSqlJsExecutor(snapshot);
    await migrateUserSchema(second.executor);
    const repo2 = createSqliteProductRepository(second.executor);

    const rows = await repo2.findAll();
    expect(rows).toHaveLength(1);
    expect(rows[0]?.name).toBe('Magnesio');
    second.close();
  });

  it('reactiva un producto inactivo sin violar el índice único de cima_nregistro', async () => {
    const handle = await createSqlJsExecutor();
    await migrateUserSchema(handle.executor);
    const repo = createSqliteProductRepository(handle.executor);

    const product = createProduct('reactivate-1', {
      name: 'Aspirina',
      productType: 'medication',
      presentation: 'Comprimidos',
      cimaNregistro: '51347',
    });
    if (typeof product === 'object' && 'kind' in product) {
      throw new Error('expected product');
    }
    await repo.save(product);
    await repo.save({ ...product, active: false });

    await repo.save({
      ...product,
      active: true,
      name: 'Aspirina actualizada',
      presentation: 'Caja nueva',
    });

    const found = await repo.findByCimaNregistro('51347');
    expect(found).toMatchObject({
      id: 'reactivate-1',
      active: true,
      name: 'Aspirina actualizada',
      presentation: 'Caja nueva',
    });
    expect(await repo.findAll()).toHaveLength(1);
    handle.close();
  });

  it('persiste cima_nregistro y permite buscar por él', async () => {
    const handle = await createSqlJsExecutor();
    await migrateUserSchema(handle.executor);
    const repo = createSqliteProductRepository(handle.executor);

    const product = createProduct('cima-1', {
      name: 'Aspirina',
      productType: 'medication',
      presentation: 'Comprimidos',
      cimaNregistro: '51347',
    });
    if (typeof product === 'object' && 'kind' in product) {
      throw new Error('expected product');
    }
    await repo.save(product);

    const found = await repo.findByCimaNregistro('51347');
    expect(found?.id).toBe('cima-1');
    handle.close();
  });

  it('elimina un producto y el wipe vacía consentimiento y productos', async () => {
    const handle = await createSqlJsExecutor();
    await migrateUserSchema(handle.executor);
    const products = createSqliteProductRepository(handle.executor);
    const consent = createSqliteConsentRepository(handle.executor);
    const wiper = createSqliteLocalDataWiper(handle.executor);

    const product = createProduct('del-1', {
      name: 'A',
      productType: 'medication',
      presentation: 'B',
    });
    if (typeof product === 'object' && 'kind' in product) {
      throw new Error('expected product');
    }
    await products.save(product);
    await consent.save(grantedConsent());

    const deleted = await deleteProduct({ products }, { id: 'del-1' });
    expect(deleted.ok).toBe(true);
    expect(await products.findAll()).toHaveLength(0);

    await consent.save(grantedConsent());
    const wiped = await wipeLocalData({ wiper });
    expect(wiped.ok).toBe(true);
    expect(await products.findAll()).toHaveLength(0);
    expect(await consent.findCurrent()).toBeNull();

    handle.close();
  });
});