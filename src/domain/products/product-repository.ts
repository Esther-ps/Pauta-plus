import type { Product } from './product.js';

export type ProductRepository = {
  save(product: Product): Promise<void>;
  findAll(): Promise<Product[]>;
  findById(id: string): Promise<Product | null>;
  findByCimaNregistro(nregistro: string): Promise<Product | null>;
  deleteById(id: string): Promise<void>;
};