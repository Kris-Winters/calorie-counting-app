import type { Image, NutritionEstimator } from '@/domain/meal/NutritionEstimator';
import type { Barcode } from '@/domain/product/Barcode';
import { Product } from '@/domain/product/Product';
import type { ProductLookup } from '@/domain/product/ProductLookup';
import type { ProductRepository } from '@/domain/product/ProductRepository';
import type { Unit } from '@/domain/product/Unit';
import type { Nutrition } from '@/domain/shared/Nutrition';

export class ProductService {
  private readonly repository: ProductRepository;
  private readonly lookup: ProductLookup;
  private readonly estimator: NutritionEstimator;

  constructor(repository: ProductRepository, lookup: ProductLookup, estimator: NutritionEstimator) {
    this.repository = repository;
    this.lookup = lookup;
    this.estimator = estimator;
  }

  async findProduct(barcode: Barcode): Promise<Product | null> {
    const stored = await this.repository.findByBarcode(barcode);
    if (stored !== null) {
      return stored;
    }
    return this.lookup.find(barcode);
  }

  async readLabel(barcode: Barcode, photo: Image): Promise<Product> {
    return this.estimator.readLabel(barcode, photo);
  }

  async saveProduct(
    barcode: Barcode,
    name: string,
    per100: Nutrition,
    unit: Unit,
    servingSize: number | null,
  ): Promise<Product> {
    const stored = await this.repository.findByBarcode(barcode);
    const product = stored ?? new Product(barcode, name, per100, unit, servingSize);
    if (stored !== null) {
      stored.change(name, per100, unit, servingSize);
    }
    await this.repository.save(product);
    return product;
  }
}
