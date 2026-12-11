import type { Product, ProductType } from '../../domain/products/product.js';
import type { ProductRepository } from '../../domain/products/product-repository.js';
import type { SqliteExecutor } from '../../platform/sqlite/sqlite-executor.js';
import { closeScheduleVersion, openScheduleVersion, withSqliteTransaction } from '../intakes/schedule-version-storage.js';
import { mapScheduleRowForIntakes, type ScheduleRow } from '../schedules/sqlite-schedule-repository.js';

type ProductRow = {
  id: string;
  name: string;
  product_type: string;
  presentation: string;
  concentration: string | null;
  notes: string | null;
  cima_nregistro: string | null;
  active: number;
};

function mapRow(row: ProductRow): Product {
  if (row.product_type !== 'medication' && row.product_type !== 'supplement') {
    throw new Error('invalid product_type');
  }
  if (row.active !== 0 && row.active !== 1) {
    throw new Error('invalid active');
  }

  return {
    id: row.id,
    name: row.name,
    productType: row.product_type as ProductType,
    presentation: row.presentation,
    concentration: row.concentration,
    notes: row.notes,
    cimaNregistro: row.cima_nregistro,
    active: row.active === 1,
  };
}

export function createSqliteProductRepository(executor: SqliteExecutor, clock = () => new Date()): ProductRepository {
  return {
    async save(product) {
      await withSqliteTransaction(executor, async () => {
        const [old] = await executor.query<ProductRow>('SELECT * FROM products WHERE id = ?;', [product.id]);
        const cutoff = clock();
        const reactivating = old && old.active === 0 && product.active;
        const changesIntakes =
          old &&
          !reactivating &&
          (old.name !== product.name || (old.active === 1) !== product.active);
        const schedules = changesIntakes
          ? await executor.query<ScheduleRow>(
              "SELECT * FROM schedules WHERE product_id = ? AND status = 'active';",
              [product.id],
            )
          : [];
        for (const schedule of schedules) await closeScheduleVersion(executor, schedule.id, cutoff);
        await executor.execute(
          `INSERT INTO products (
            id, name, product_type, presentation, concentration, notes, cima_nregistro, active
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
          ON CONFLICT(id) DO UPDATE SET
            name = excluded.name,
            product_type = excluded.product_type,
            presentation = excluded.presentation,
            concentration = excluded.concentration,
            notes = excluded.notes,
            cima_nregistro = excluded.cima_nregistro,
            active = excluded.active;`,
          [
            product.id,
            product.name,
            product.productType,
            product.presentation,
            product.concentration,
            product.notes,
            product.cimaNregistro,
            product.active ? 1 : 0,
          ],
        );
        if (product.active && !reactivating) {
          for (const row of schedules) {
            await openScheduleVersion(executor, mapScheduleRowForIntakes(row), cutoff);
          }
        }
      });
    },
    async findAll() {
      const rows = await executor.query<ProductRow>('SELECT * FROM products;');
      return rows.map(mapRow);
    },
    async findById(id) {
      const rows = await executor.query<ProductRow>(
        'SELECT * FROM products WHERE id = ?;',
        [id],
      );
      if (rows.length === 0) {
        return null;
      }
      return mapRow(rows[0]);
    },
    async findByCimaNregistro(nregistro) {
      const rows = await executor.query<ProductRow>(
        'SELECT * FROM products WHERE cima_nregistro = ?;',
        [nregistro],
      );
      if (rows.length === 0) {
        return null;
      }
      return mapRow(rows[0]);
    },
    async deleteById(id) {
      await withSqliteTransaction(executor, async () => {
        const cutoff = clock();
        const rows = await executor.query<{ id: string }>('SELECT id FROM schedules WHERE product_id = ?;', [id]);
        for (const row of rows) await closeScheduleVersion(executor, row.id, cutoff);
        await executor.execute('DELETE FROM products WHERE id = ?;', [id]);
      });
    },
  };
}
