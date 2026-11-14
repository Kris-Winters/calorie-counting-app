import { Nutrition } from '@/domain/shared/Nutrition';

describe('Nutrition', () => {
  it('cannot have a negative number', () => {
    expect(() => new Nutrition(530, -1, 55, 19)).toThrow(
      'Calories, protein, carbs and fat cannot be negative.',
    );
  });
});
