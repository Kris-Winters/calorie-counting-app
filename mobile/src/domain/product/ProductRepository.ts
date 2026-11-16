import type { Barcode } from './Barcode';
import type { Product } from './Product';

export interface ProductRepository {
  save(product: Product): Promise<void>;
  findByBarcode(barcode: Barcode): Promise<Product | null>;
}
