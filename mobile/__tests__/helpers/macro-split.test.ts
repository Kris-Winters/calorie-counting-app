import { macroSplit } from '@/helpers/macro-split';

describe('macroSplit', () => {
  it('gives the share of the kcal that comes from each macro', () => {
    const split = macroSplit({ protein: 107, carbs: 170, fat: 62 });

    expect(split).toEqual({ protein: 26, carbs: 41, fat: 33 });
  });
});
