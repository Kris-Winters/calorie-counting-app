import { MealId } from '@/domain/meal/MealId';

describe('MealId', () => {
  it('cannot be empty', () => {
    expect(() => new MealId('   ')).toThrow('A meal id cannot be empty.');
  });
});
