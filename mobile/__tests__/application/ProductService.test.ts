import { ProductService } from '@/application/ProductService';
import type { Image, NutritionEstimator } from '@/domain/meal/NutritionEstimator';
import { Barcode } from '@/domain/product/Barcode';
import { Product } from '@/domain/product/Product';
import type { ProductLookup } from '@/domain/product/ProductLookup';
import type { ProductRepository } from '@/domain/product/ProductRepository';
import { Unit } from '@/domain/product/Unit';
import { ItemDraft } from '@/domain/shared/ItemDraft';
import { Nutrition } from '@/domain/shared/Nutrition';

class InMemoryProductRepository implements ProductRepository {
  private readonly products = new Map<string, Product>();

  async save(product: Product): Promise<void> {
    this.products.set(product.barcode.value, product);
  }

  async findByBarcode(barcode: Barcode): Promise<Product | null> {
    return this.products.get(barcode.value) ?? null;
  }
}

class KnownProducts implements ProductLookup {
  private readonly products: Map<string, Product>;

  constructor(products: readonly Product[]) {
    this.products = new Map(products.map((product) => [product.barcode.value, product]));
  }

  async find(barcode: Barcode): Promise<Product | null> {
    return this.products.get(barcode.value) ?? null;
  }
}

class LabelReader implements NutritionEstimator {
  private readonly label: Product;

  constructor(label: Product) {
    this.label = label;
  }

  async estimate(): Promise<readonly ItemDraft[]> {
    return [];
  }

  async estimatePhoto(): Promise<readonly ItemDraft[]> {
    return [];
  }

  async readLabel(): Promise<Product> {
    return this.label;
  }
}

const photo: Image = { base64: 'aGVsbG8=', mediaType: 'image/jpeg' };
const noLabel = new LabelReader(
  new Product(new Barcode('00000000'), 'Unused', new Nutrition(0, 0, 0, 0), Unit.GRAM, null),
);

describe('ProductService', () => {
  it('finds a product kept on the device without asking outside', async () => {
    const barcode = new Barcode('5449000000996');
    const products = new InMemoryProductRepository();
    await products.save(new Product(barcode, 'Cola (kept)', new Nutrition(42, 0, 10.6, 0), Unit.MILLILITRE, 330));
    const outside = new KnownProducts([
      new Product(barcode, 'Cola (outside)', new Nutrition(44, 0, 10.9, 0), Unit.MILLILITRE, 330),
    ]);
    const service = new ProductService(products, outside, noLabel);

    const product = await service.findProduct(barcode);

    expect(product?.name).toBe('Cola (kept)');
  });

  it('asks outside when the device does not know the barcode', async () => {
    const barcode = new Barcode('5449000000996');
    const outside = new KnownProducts([
      new Product(barcode, 'Coca-Cola Original', new Nutrition(44, 0, 10.9, 0), Unit.MILLILITRE, 330),
    ]);
    const service = new ProductService(new InMemoryProductRepository(), outside, noLabel);

    const product = await service.findProduct(barcode);

    expect(product?.name).toBe('Coca-Cola Original');
  });

  it('finds nothing when neither the device nor outside knows the barcode', async () => {
    const service = new ProductService(new InMemoryProductRepository(), new KnownProducts([]), noLabel);

    const product = await service.findProduct(new Barcode('96385074'));

    expect(product).toBeNull();
  });

  it('does not keep a product it found outside', async () => {
    const barcode = new Barcode('5449000000996');
    const products = new InMemoryProductRepository();
    const outside = new KnownProducts([
      new Product(barcode, 'Coca-Cola Original', new Nutrition(44, 0, 10.9, 0), Unit.MILLILITRE, 330),
    ]);
    const service = new ProductService(products, outside, noLabel);

    await service.findProduct(barcode);

    expect(await products.findByBarcode(barcode)).toBeNull();
  });

  it('returns the product read from the photo of a label', async () => {
    const barcode = new Barcode('5411188080213');
    const label = new Product(barcode, 'Soy drink', new Nutrition(33, 3.3, 0.2, 1.8), Unit.MILLILITRE, 250);
    const service = new ProductService(
      new InMemoryProductRepository(),
      new KnownProducts([]),
      new LabelReader(label),
    );

    const product = await service.readLabel(barcode, photo);

    expect(product.name).toBe('Soy drink');
  });

  it('does not keep a product read from a label', async () => {
    const barcode = new Barcode('5411188080213');
    const products = new InMemoryProductRepository();
    const label = new Product(barcode, 'Soy drink', new Nutrition(33, 3.3, 0.2, 1.8), Unit.MILLILITRE, 250);
    const service = new ProductService(products, new KnownProducts([]), new LabelReader(label));

    await service.readLabel(barcode, photo);

    expect(await products.findByBarcode(barcode)).toBeNull();
  });

  it('keeps a confirmed product that was not kept before', async () => {
    const barcode = new Barcode('5411188080213');
    const products = new InMemoryProductRepository();
    const service = new ProductService(products, new KnownProducts([]), noLabel);

    await service.saveProduct(barcode, 'Soy drink', new Nutrition(33, 3.3, 0.2, 1.8), Unit.MILLILITRE, 250);

    const stored = await products.findByBarcode(barcode);
    expect(stored?.name).toBe('Soy drink');
  });

  it('replaces the values of a product that was kept before', async () => {
    const barcode = new Barcode('5411188080213');
    const products = new InMemoryProductRepository();
    const service = new ProductService(products, new KnownProducts([]), noLabel);
    await service.saveProduct(barcode, 'Soy drink', new Nutrition(33, 3.3, 0.2, 1.8), Unit.MILLILITRE, 250);

    await service.saveProduct(
      barcode,
      'Alpro Soya Original',
      new Nutrition(39, 3, 2.5, 1.8),
      Unit.MILLILITRE,
      null,
    );

    const stored = await products.findByBarcode(barcode);
    expect(stored?.draftFor(100)).toEqual(
      new ItemDraft('Alpro Soya Original, 100 ml', new Nutrition(39, 3, 2.5, 1.8)),
    );
  });

  it('does not keep a product without a name', async () => {
    const service = new ProductService(new InMemoryProductRepository(), new KnownProducts([]), noLabel);

    await expect(
      service.saveProduct(
        new Barcode('5411188080213'),
        '  ',
        new Nutrition(33, 3.3, 0.2, 1.8),
        Unit.MILLILITRE,
        250,
      ),
    ).rejects.toThrow('A product needs a name.');
  });
});
