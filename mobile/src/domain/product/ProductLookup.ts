import type { Barcode } from './Barcode';
import type { Product } from './Product';

export interface ProductLookup {
  find(barcode: Barcode): Promise<Product | null>;
}
