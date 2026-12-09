import type { ConsentRepository } from '../../domain/consent/consent-repository.js';
import type { ProductRepository } from '../../domain/products/product-repository.js';

export type IdGenerator = {
  next(): string;
};

export type RegisterProductDeps = {
  products: ProductRepository;
  consent: ConsentRepository;
  ids: IdGenerator;
};