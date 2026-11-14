import { MealItem } from '@/domain/meal/MealItem';
import { MealItemId } from '@/domain/meal/MealItemId';
import { Nutrition } from '@/domain/shared/Nutrition';

describe('MealItem', () => {
  it('needs a name', () => {
    const id = new MealItemId('item-1');
    const nutrition = new Nutrition(530, 34, 55, 19);

    expect(() => new MealItem(id, '   ', nutrition)).toThrow('An item needs a name.');
  });
});
