import { formatCalories } from '@/helpers/format';

describe('formatCalories', () => {
  it('puts a space between the thousands', () => {
    expect(formatCalories(1610)).toBe('1 610');
  });
});
