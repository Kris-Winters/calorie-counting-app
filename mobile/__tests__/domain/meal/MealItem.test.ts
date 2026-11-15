import { MealItem } from '@/domain/meal/MealItem';
import { MealItemId } from '@/domain/meal/MealItemId';
import { Micronutrients } from '@/domain/shared/Micronutrients';
import { Nutrition } from '@/domain/shared/Nutrition';

describe('MealItem', () => {
  it('needs a name', () => {
    const id = new MealItemId('item-1');
    const nutrition = new Nutrition(530, 34, 55, 19);

    expect(() => new MealItem(id, '   ', nutrition)).toThrow('An item needs a name.');
  });

  it('has portion 1 when no portion is given', () => {
    const item = new MealItem(
      new MealItemId('item-1'),
      'Chicken wrap large',
      new Nutrition(530, 34, 55, 19),
    );

    expect(item.portion).toBe(1);
  });

  it('does not take a portion of 0', () => {
    const id = new MealItemId('item-1');
    const nutrition = new Nutrition(515, 25, 66, 17);

    expect(() => new MealItem(id, 'Spaghetti bolognese', nutrition, 0)).toThrow(
      'A portion must be above 0.',
    );
  });

  it('does not take a negative portion', () => {
    const id = new MealItemId('item-1');
    const nutrition = new Nutrition(515, 25, 66, 17);

    expect(() => new MealItem(id, 'Spaghetti bolognese', nutrition, -0.5)).toThrow(
      'A portion must be above 0.',
    );
  });

  it('does not take a portion that is not a number', () => {
    const id = new MealItemId('item-1');
    const nutrition = new Nutrition(515, 25, 66, 17);

    expect(() => new MealItem(id, 'Spaghetti bolognese', nutrition, Number.NaN)).toThrow(
      'A portion must be above 0.',
    );
  });

  it('counts half a portion as half its numbers, with the kcal rounded', () => {
    const item = new MealItem(
      new MealItemId('item-1'),
      'Spaghetti bolognese (large plate, about 450 g)',
      new Nutrition(515, 25, 66, 17),
      0.5,
    );

    expect(item.total()).toEqual(new Nutrition(258, 12.5, 33, 8.5));
  });

  it('counts one and a half portions as one and a half times its numbers', () => {
    const item = new MealItem(
      new MealItemId('item-1'),
      'Spaghetti bolognese (large plate, about 450 g)',
      new Nutrition(515, 25, 66, 17),
      1.5,
    );

    expect(item.total()).toEqual(new Nutrition(773, 37.5, 99, 25.5));
  });

  it('gives clean grams for a fine-tuned portion', () => {
    const item = new MealItem(
      new MealItemId('item-1'),
      'Spaghetti bolognese (large plate, about 450 g)',
      new Nutrition(515, 25, 66, 17),
      1.1,
    );

    expect(item.total()).toEqual(new Nutrition(567, 27.5, 72.6, 18.7));
  });

  it('keeps its name and numbers for the whole portion', () => {
    const item = new MealItem(
      new MealItemId('item-1'),
      'Spaghetti bolognese (large plate, about 450 g)',
      new Nutrition(515, 25, 66, 17),
      0.5,
    );

    expect(item.nutrition).toEqual(new Nutrition(515, 25, 66, 17));
  });

  it('counts one and a half portions as one and a half times each known micronutrient', () => {
    const item = new MealItem(
      new MealItemId('item-1'),
      'Apple (1 medium)',
      new Nutrition(95, 0.5, 25, 0.3, new Micronutrients({ fibre: 4.4, potassium: 195 })),
      1.5,
    );

    expect(item.total().micros).toEqual(new Micronutrients({ fibre: 6.6, potassium: 292.5 }));
  });

  it('leaves a micronutrient that is not known empty at any portion', () => {
    const item = new MealItem(
      new MealItemId('item-1'),
      'Apple (1 medium)',
      new Nutrition(95, 0.5, 25, 0.3, new Micronutrients({ fibre: 4.4 })),
      0.5,
    );

    expect(item.total().micros.zinc).toBeNull();
  });
});
