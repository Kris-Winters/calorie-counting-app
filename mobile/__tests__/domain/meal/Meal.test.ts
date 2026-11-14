import { Meal } from '@/domain/meal/Meal';

describe('Meal', () => {
  it('needs at least one item', () => {
    const eatenAt = new Date(2026, 10, 14, 12, 30);

    expect(() => Meal.log(eatenAt, [])).toThrow('A meal needs at least one item.');
  });
});
