import { macroCalories, macroSplit } from '@/helpers/macro-split';

describe('macroSplit', () => {
  it('gives the share of the kcal that comes from each macro', () => {
    const split = macroSplit({ protein: 107, carbs: 170, fat: 62 });

    expect(split).toEqual({ protein: 26, carbs: 41, fat: 33 });
  });
});

describe('macroCalories', () => {
  it('counts 4 kcal per gram of protein and carbs and 9 per gram of fat', () => {
    const kcal = macroCalories({ protein: 150, carbs: 200, fat: 70 });

    expect(kcal).toBe(2030);
  });

  it('rounds to a whole kcal', () => {
    const kcal = macroCalories({ protein: 0, carbs: 0, fat: 0.5 });

    expect(kcal).toBe(5);
  });

  it('rounds a half up when the sum carries float noise', () => {
    const kcal = macroCalories({ protein: 0, carbs: 0.7, fat: 4.3 });

    expect(kcal).toBe(42);
  });

  it('gives 0 when there are no macros', () => {
    const kcal = macroCalories({ protein: 0, carbs: 0, fat: 0 });

    expect(kcal).toBe(0);
  });
});
