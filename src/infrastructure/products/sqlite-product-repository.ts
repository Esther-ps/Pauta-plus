import type { Product, ProductType } from '../../domain/products/product.js';
import type { ProductRepository } from '../../domain/products/product-repository.js';
import type { SqliteExecutor } from '../../platform/sqlite/sqlite-executor.js';

type ProductRow = {
  id: string;
  name: string;
  product_type: string;
  presentation: string;
  concentration: string | null;
  notes: string | null;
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
    active: row.active === 1,
  };
}

async function persistIfNeeded(executor: SqliteExecutor): Promise<void> {
  if (executor.persist) {
    await executor.persist();
  }
}

export function createSqliteProductRepository(executor: SqliteExecutor): ProductRepository {
  return {
    async save(product) {
      await executor.execute(
        `INSERT INTO products (
          id, name, product_type, presentation, concentration, notes, active
        ) VALUES (?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT(id) DO UPDATE SET
          name = excluded.name,
          product_type = excluded.product_type,
          presentation = excluded.presentation,
          concentration = excluded.concentration,
          notes = excluded.notes,
          active = excluded.active;`,
        [
          product.id,
          product.name,
          product.productType,
          product.presentation,
          product.concentration,
          product.notes,
          product.active ? 1 : 0,
        ],
      );
      await persistIfNeeded(executor);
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
    async deleteById(id) {
      await executor.execute('DELETE FROM products WHERE id = ?;', [id]);
      await persistIfNeeded(executor);
    },
  };
}