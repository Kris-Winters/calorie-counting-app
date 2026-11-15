import { Barcode } from '@/domain/product/Barcode';
import { Product } from '@/domain/product/Product';
import { Unit } from '@/domain/product/Unit';
import { ItemDraft } from '@/domain/shared/ItemDraft';
import { Micronutrients } from '@/domain/shared/Micronutrients';
import { Nutrition } from '@/domain/shared/Nutrition';

describe('Product', () => {
  it('needs a name', () => {
    const barcode = new Barcode('5411188080213');

    expect(
      () => new Product(barcode, '   ', new Nutrition(33, 3.3, 0.2, 1.8), Unit.MILLILITRE, 250),
    ).toThrow('A product needs a name.');
  });

  it('does not take a serving size of 0', () => {
    const barcode = new Barcode('5411188080213');

    expect(
      () => new Product(barcode, 'Soy drink', new Nutrition(33, 3.3, 0.2, 1.8), Unit.MILLILITRE, 0),
    ).toThrow('A serving size must be above 0.');
  });

  it('does not take a negative serving size', () => {
    const barcode = new Barcode('5411188080213');

    expect(
      () => new Product(barcode, 'Soy drink', new Nutrition(33, 3.3, 0.2, 1.8), Unit.MILLILITRE, -250),
    ).toThrow('A serving size must be above 0.');
  });

  it('can be without a serving size', () => {
    const product = new Product(
      new Barcode('3017620422003'),
      'Nutella',
      new Nutrition(539, 6.3, 57.5, 30.9),
      Unit.GRAM,
      null,
    );

    expect(product.servingSize).toBeNull();
  });

  it('does not take a unit other than grams or millilitres', () => {
    const barcode = new Barcode('5411188080213');

    expect(
      () => new Product(barcode, 'Soy drink', new Nutrition(33, 3.3, 0.2, 1.8), 'LITRE' as Unit, 250),
    ).toThrow('A product is measured in grams or millilitres.');
  });

  it('makes an item named after the product, the amount and millilitres', () => {
    const product = new Product(
      new Barcode('5411188080213'),
      'Soy drink',
      new Nutrition(33, 3.3, 0.2, 1.8),
      Unit.MILLILITRE,
      250,
    );

    const draft = product.draftFor(250);

    expect(draft.name).toBe('Soy drink, 250 ml');
  });

  it('makes an item named after the product, the amount and grams', () => {
    const product = new Product(
      new Barcode('3017620422003'),
      'Nutella',
      new Nutrition(539, 6.3, 57.5, 30.9),
      Unit.GRAM,
      null,
    );

    const draft = product.draftFor(15);

    expect(draft.name).toBe('Nutella, 15 g');
  });

  it('keeps the decimals of the amount in the name', () => {
    const product = new Product(
      new Barcode('3017620422003'),
      'Nutella',
      new Nutrition(539, 6.3, 57.5, 30.9),
      Unit.GRAM,
      null,
    );

    const draft = product.draftFor(37.5);

    expect(draft.name).toBe('Nutella, 37.5 g');
  });

  it('counts the values per 100 for the amount, with the kcal rounded', () => {
    const product = new Product(
      new Barcode('5411188080213'),
      'Soy drink',
      new Nutrition(33, 3.3, 0.2, 1.8),
      Unit.MILLILITRE,
      250,
    );

    const draft = product.draftFor(250);

    expect(draft.nutrition).toEqual(new Nutrition(83, 8.25, 0.5, 4.5));
  });

  it('counts a known micronutrient for the amount and leaves an empty one empty', () => {
    const product = new Product(
      new Barcode('5411188080213'),
      'Soy drink',
      new Nutrition(33, 3.3, 0.2, 1.8, new Micronutrients({ calcium: 120, vitaminD: 0.75 })),
      Unit.MILLILITRE,
      250,
    );

    const draft = product.draftFor(250);

    expect(draft.nutrition.micros).toEqual(new Micronutrients({ calcium: 300, vitaminD: 1.875 }));
  });

  it('makes an item with portion 1', () => {
    const product = new Product(
      new Barcode('5411188080213'),
      'Soy drink',
      new Nutrition(33, 3.3, 0.2, 1.8),
      Unit.MILLILITRE,
      250,
    );

    const draft = product.draftFor(250);

    expect(draft.portion).toBe(1);
  });

  it('makes an item that is an ordinary item draft', () => {
    const product = new Product(
      new Barcode('3017620422003'),
      'Nutella',
      new Nutrition(539, 6.3, 57.5, 30.9),
      Unit.GRAM,
      null,
    );

    const draft = product.draftFor(100);

    expect(draft).toEqual(new ItemDraft('Nutella, 100 g', new Nutrition(539, 6.3, 57.5, 30.9)));
  });

  it('does not make an item for an amount of 0', () => {
    const product = new Product(
      new Barcode('5411188080213'),
      'Soy drink',
      new Nutrition(33, 3.3, 0.2, 1.8),
      Unit.MILLILITRE,
      250,
    );

    expect(() => product.draftFor(0)).toThrow('An amount must be above 0.');
  });

  it('takes a new name and new values when it is changed', () => {
    const product = new Product(
      new Barcode('5411188080213'),
      'Soy drink',
      new Nutrition(33, 3.3, 0.2, 1.8),
      Unit.MILLILITRE,
      250,
    );

    product.change('Alpro Soya Original', new Nutrition(39, 3, 2.5, 1.8), Unit.MILLILITRE, 200);

    expect(product.draftFor(100)).toEqual(
      new ItemDraft('Alpro Soya Original, 100 ml', new Nutrition(39, 3, 2.5, 1.8)),
    );
  });

  it('does not take an empty name when it is changed', () => {
    const product = new Product(
      new Barcode('5411188080213'),
      'Soy drink',
      new Nutrition(33, 3.3, 0.2, 1.8),
      Unit.MILLILITRE,
      250,
    );

    expect(() =>
      product.change('  ', new Nutrition(33, 3.3, 0.2, 1.8), Unit.MILLILITRE, 250),
    ).toThrow('A product needs a name.');
  });

  it('keeps its old values when a change is refused', () => {
    const product = new Product(
      new Barcode('5411188080213'),
      'Soy drink',
      new Nutrition(33, 3.3, 0.2, 1.8),
      Unit.MILLILITRE,
      250,
    );

    expect(() =>
      product.change('Alpro Soya Original', new Nutrition(39, 3, 2.5, 1.8), Unit.MILLILITRE, 0),
    ).toThrow('A serving size must be above 0.');
    expect(product.name).toBe('Soy drink');
  });
});
