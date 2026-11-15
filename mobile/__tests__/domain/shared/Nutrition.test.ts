import { Micronutrients } from '@/domain/shared/Micronutrients';
import { Nutrition } from '@/domain/shared/Nutrition';

describe('Nutrition', () => {
  it('cannot have a negative number', () => {
    expect(() => new Nutrition(530, -1, 55, 19)).toThrow(
      'Calories, protein, carbs and fat cannot be negative.',
    );
  });

  it('has twelve empty micronutrients when none are given', () => {
    const nutrition = new Nutrition(95, 0.5, 25, 0.3);

    expect(nutrition.micros).toEqual(new Micronutrients());
  });

  it('keeps the micronutrients it is given', () => {
    const nutrition = new Nutrition(95, 0.5, 25, 0.3, new Micronutrients({ fibre: 4.4, caffeine: 0 }));

    expect(nutrition.micros).toEqual(new Micronutrients({ fibre: 4.4, caffeine: 0 }));
  });
});
