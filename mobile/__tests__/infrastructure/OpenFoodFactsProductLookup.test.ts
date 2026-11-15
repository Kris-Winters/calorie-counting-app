import { Barcode } from '@/domain/product/Barcode';
import { Unit } from '@/domain/product/Unit';
import { Micronutrients } from '@/domain/shared/Micronutrients';
import { Nutrition } from '@/domain/shared/Nutrition';
import { OpenFoodFactsProductLookup } from '@/infrastructure/OpenFoodFactsProductLookup';

afterEach(() => {
  jest.restoreAllMocks();
});

describe('OpenFoodFactsProductLookup', () => {
  it('turns a product of Open Food Facts into a product with its values per 100', async () => {
    const answer = JSON.stringify({
      status: 'success',
      product: {
        product_name: 'Nutella',
        product_quantity_unit: 'g',
        nutriments: {
          'energy-kcal_100g': 539,
          proteins_100g: 6.3,
          carbohydrates_100g: 57.5,
          fat_100g: 30.9,
        },
      },
    });
    jest
      .spyOn(globalThis, 'fetch')
      .mockResolvedValue({ ok: true, status: 200, text: async () => answer } as Response);
    const lookup = new OpenFoodFactsProductLookup();

    const product = await lookup.find(new Barcode('3017620422003'));

    expect(product?.per100).toEqual(new Nutrition(539, 6.3, 57.5, 30.9));
  });

  it('keeps the name Open Food Facts gives', async () => {
    const answer = JSON.stringify({
      product: {
        product_name: ' Nutella ',
        nutriments: { 'energy-kcal_100g': 539, proteins_100g: 6.3, carbohydrates_100g: 57.5, fat_100g: 30.9 },
      },
    });
    jest
      .spyOn(globalThis, 'fetch')
      .mockResolvedValue({ ok: true, status: 200, text: async () => answer } as Response);
    const lookup = new OpenFoodFactsProductLookup();

    const product = await lookup.find(new Barcode('3017620422003'));

    expect(product?.name).toBe('Nutella');
  });

  it('keeps the barcode that was asked for', async () => {
    const answer = JSON.stringify({
      code: '3017620422003',
      product: {
        product_name: 'Nutella',
        nutriments: { 'energy-kcal_100g': 539, proteins_100g: 6.3, carbohydrates_100g: 57.5, fat_100g: 30.9 },
      },
    });
    jest
      .spyOn(globalThis, 'fetch')
      .mockResolvedValue({ ok: true, status: 200, text: async () => answer } as Response);
    const lookup = new OpenFoodFactsProductLookup();

    const product = await lookup.find(new Barcode('03017620422003'));

    expect(product?.barcode).toEqual(new Barcode('03017620422003'));
  });

  it('rounds the kcal to a whole number', async () => {
    const answer = JSON.stringify({
      product: {
        product_name: 'Coca-Cola Original',
        nutriments: { 'energy-kcal_100g': 43.6, proteins_100g: 0, carbohydrates_100g: 10.9, fat_100g: 0 },
      },
    });
    jest
      .spyOn(globalThis, 'fetch')
      .mockResolvedValue({ ok: true, status: 200, text: async () => answer } as Response);
    const lookup = new OpenFoodFactsProductLookup();

    const product = await lookup.find(new Barcode('5449000000996'));

    expect(product?.per100.calories).toBe(44);
  });

  it('turns the grams of Open Food Facts into the units of each micronutrient', async () => {
    const answer = JSON.stringify({
      product: {
        product_name: 'Soy yogurt',
        nutriments: {
          'energy-kcal_100g': 51,
          proteins_100g: 4,
          carbohydrates_100g: 2.1,
          fat_100g: 2.3,
          caffeine_100g: 0.032,
          fiber_100g: 1,
          sugars_100g: 2.1,
          salt_100g: 0.25,
          'vitamin-c_100g': 0.0084,
          'vitamin-d_100g': 7.5e-7,
          'vitamin-b12_100g': 3.8e-7,
          calcium_100g: 0.12,
          iron_100g: 0.0006,
          magnesium_100g: 0.017,
          potassium_100g: 0.195,
          zinc_100g: 0.0004,
        },
      },
    });
    jest
      .spyOn(globalThis, 'fetch')
      .mockResolvedValue({ ok: true, status: 200, text: async () => answer } as Response);
    const lookup = new OpenFoodFactsProductLookup();

    const product = await lookup.find(new Barcode('5411188080213'));

    expect(product?.per100.micros).toEqual(
      new Micronutrients({
        caffeine: 32,
        fibre: 1,
        sugar: 2.1,
        salt: 0.25,
        vitaminC: 8.4,
        vitaminD: 0.75,
        vitaminB12: 0.38,
        calcium: 120,
        iron: 0.6,
        magnesium: 17,
        potassium: 195,
        zinc: 0.4,
      }),
    );
  });

  it('leaves a micronutrient that Open Food Facts does not give empty', async () => {
    const answer = JSON.stringify({
      product: {
        product_name: 'Nutella',
        nutriments: {
          'energy-kcal_100g': 539,
          proteins_100g: 6.3,
          carbohydrates_100g: 57.5,
          fat_100g: 30.9,
          salt_100g: 0.107,
          sodium_100g: 0.0428,
        },
      },
    });
    jest
      .spyOn(globalThis, 'fetch')
      .mockResolvedValue({ ok: true, status: 200, text: async () => answer } as Response);
    const lookup = new OpenFoodFactsProductLookup();

    const product = await lookup.find(new Barcode('3017620422003'));

    expect(product?.per100.micros).toEqual(new Micronutrients({ salt: 0.107 }));
  });

  it('counts a product in grams when nothing says it is a volume', async () => {
    const answer = JSON.stringify({
      product: {
        product_name: 'Nutella',
        nutriments: { 'energy-kcal_100g': 539, proteins_100g: 6.3, carbohydrates_100g: 57.5, fat_100g: 30.9 },
      },
    });
    jest
      .spyOn(globalThis, 'fetch')
      .mockResolvedValue({ ok: true, status: 200, text: async () => answer } as Response);
    const lookup = new OpenFoodFactsProductLookup();

    const product = await lookup.find(new Barcode('3017620422003'));

    expect(product?.unit).toBe(Unit.GRAM);
  });

  it('counts a product in millilitres when its serving is in ml', async () => {
    const answer = JSON.stringify({
      product: {
        product_name: 'Coca-Cola Original',
        serving_quantity: 330,
        serving_quantity_unit: 'ml',
        nutriments: { 'energy-kcal_100g': 44, proteins_100g: 0, carbohydrates_100g: 10.9, fat_100g: 0 },
      },
    });
    jest
      .spyOn(globalThis, 'fetch')
      .mockResolvedValue({ ok: true, status: 200, text: async () => answer } as Response);
    const lookup = new OpenFoodFactsProductLookup();

    const product = await lookup.find(new Barcode('5449000000996'));

    expect(product?.unit).toBe(Unit.MILLILITRE);
  });

  it('counts a product in millilitres when its quantity is in cl', async () => {
    const answer = JSON.stringify({
      product: {
        product_name: 'Orange juice',
        product_quantity_unit: 'cl',
        nutriments: { 'energy-kcal_100g': 45, proteins_100g: 0.7, carbohydrates_100g: 10, fat_100g: 0.2 },
      },
    });
    jest
      .spyOn(globalThis, 'fetch')
      .mockResolvedValue({ ok: true, status: 200, text: async () => answer } as Response);
    const lookup = new OpenFoodFactsProductLookup();

    const product = await lookup.find(new Barcode('5449000000996'));

    expect(product?.unit).toBe(Unit.MILLILITRE);
  });

  it('takes the serving size in the unit of the product', async () => {
    const answer = JSON.stringify({
      product: {
        product_name: 'Coca-Cola Original',
        serving_quantity: 330,
        serving_quantity_unit: 'ml',
        nutriments: { 'energy-kcal_100g': 44, proteins_100g: 0, carbohydrates_100g: 10.9, fat_100g: 0 },
      },
    });
    jest
      .spyOn(globalThis, 'fetch')
      .mockResolvedValue({ ok: true, status: 200, text: async () => answer } as Response);
    const lookup = new OpenFoodFactsProductLookup();

    const product = await lookup.find(new Barcode('5449000000996'));

    expect(product?.servingSize).toBe(330);
  });

  it('turns a serving in cl into millilitres', async () => {
    const answer = JSON.stringify({
      product: {
        product_name: 'Orange juice',
        serving_quantity: 25,
        serving_quantity_unit: 'cl',
        nutriments: { 'energy-kcal_100g': 45, proteins_100g: 0.7, carbohydrates_100g: 10, fat_100g: 0.2 },
      },
    });
    jest
      .spyOn(globalThis, 'fetch')
      .mockResolvedValue({ ok: true, status: 200, text: async () => answer } as Response);
    const lookup = new OpenFoodFactsProductLookup();

    const product = await lookup.find(new Barcode('5449000000996'));

    expect(product?.servingSize).toBe(250);
  });

  it('has no serving size when the serving is 0', async () => {
    const answer = JSON.stringify({
      product: {
        product_name: 'Nutella',
        serving_quantity: 0,
        serving_quantity_unit: 'g',
        nutriments: { 'energy-kcal_100g': 539, proteins_100g: 6.3, carbohydrates_100g: 57.5, fat_100g: 30.9 },
      },
    });
    jest
      .spyOn(globalThis, 'fetch')
      .mockResolvedValue({ ok: true, status: 200, text: async () => answer } as Response);
    const lookup = new OpenFoodFactsProductLookup();

    const product = await lookup.find(new Barcode('3017620422003'));

    expect(product?.servingSize).toBeNull();
  });

  it('finds nothing when Open Food Facts does not know the barcode', async () => {
    const answer = JSON.stringify({
      status: 'failure',
      result: { id: 'product_not_found' },
    });
    jest
      .spyOn(globalThis, 'fetch')
      .mockResolvedValue({ ok: false, status: 404, text: async () => answer } as Response);
    const lookup = new OpenFoodFactsProductLookup();

    const product = await lookup.find(new Barcode('96385074'));

    expect(product).toBeNull();
  });

  it('finds nothing when the product has no name', async () => {
    const answer = JSON.stringify({
      product: {
        product_name: '',
        nutriments: { 'energy-kcal_100g': 539, proteins_100g: 6.3, carbohydrates_100g: 57.5, fat_100g: 30.9 },
      },
    });
    jest
      .spyOn(globalThis, 'fetch')
      .mockResolvedValue({ ok: true, status: 200, text: async () => answer } as Response);
    const lookup = new OpenFoodFactsProductLookup();

    const product = await lookup.find(new Barcode('3017620422003'));

    expect(product).toBeNull();
  });

  it('finds nothing when the product has no kcal', async () => {
    const answer = JSON.stringify({
      product: {
        product_name: 'Nutella',
        nutriments: { 'energy-kj_100g': 2252, proteins_100g: 6.3, carbohydrates_100g: 57.5, fat_100g: 30.9 },
      },
    });
    jest
      .spyOn(globalThis, 'fetch')
      .mockResolvedValue({ ok: true, status: 200, text: async () => answer } as Response);
    const lookup = new OpenFoodFactsProductLookup();

    const product = await lookup.find(new Barcode('3017620422003'));

    expect(product).toBeNull();
  });

  it('says Open Food Facts is busy when it answers 429', async () => {
    jest
      .spyOn(globalThis, 'fetch')
      .mockResolvedValue({ ok: false, status: 429, text: async () => '' } as Response);
    const lookup = new OpenFoodFactsProductLookup();

    await expect(lookup.find(new Barcode('3017620422003'))).rejects.toThrow(
      'Open Food Facts is busy right now; wait a minute and try again.',
    );
  });

  it('says Open Food Facts has problems when it answers 503', async () => {
    jest
      .spyOn(globalThis, 'fetch')
      .mockResolvedValue({ ok: false, status: 503, text: async () => '' } as Response);
    const lookup = new OpenFoodFactsProductLookup();

    await expect(lookup.find(new Barcode('3017620422003'))).rejects.toThrow(
      'Open Food Facts is having problems right now; try again later.',
    );
  });

  it('says Open Food Facts could not be reached when there is no connection', async () => {
    jest.spyOn(globalThis, 'fetch').mockRejectedValue(new TypeError('Network request failed'));
    const lookup = new OpenFoodFactsProductLookup();

    await expect(lookup.find(new Barcode('3017620422003'))).rejects.toThrow(
      'Open Food Facts could not be reached; check your internet connection and try again.',
    );
  });

  it('asks for the barcode with the app’s own User-Agent', async () => {
    const fetchSpy = jest
      .spyOn(globalThis, 'fetch')
      .mockResolvedValue({ ok: false, status: 404, text: async () => '{}' } as Response);
    const lookup = new OpenFoodFactsProductLookup();

    await lookup.find(new Barcode('3017620422003'));

    expect(fetchSpy).toHaveBeenCalledWith(
      'https://world.openfoodfacts.org/api/v3.4/product/3017620422003?fields=product_name,nutriments,serving_quantity,serving_quantity_unit,product_quantity_unit',
      expect.objectContaining({ headers: { 'User-Agent': 'calorie-counting-app/1.0 (personal use)' } }),
    );
  });
});
