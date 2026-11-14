import { MealItemId } from '@/domain/meal/MealItemId';

describe('MealItemId', () => {
  it('cannot be empty', () => {
    expect(() => new MealItemId('   ')).toThrow('An item id cannot be empty.');
  });
});
