import { formatCalories, formatLongDay } from '@/helpers/format';

describe('formatCalories', () => {
  it('puts a space between the thousands', () => {
    expect(formatCalories(1610)).toBe('1 610');
  });
});

describe('formatLongDay', () => {
  it('names the weekday and the date', () => {
    expect(formatLongDay(new Date(2026, 10, 12), new Date(2026, 10, 14))).toBe('Thursday 12 Nov');
  });

  it('adds the year to a day of another year', () => {
    expect(formatLongDay(new Date(2025, 11, 30), new Date(2026, 0, 2))).toBe('Tuesday 30 Dec 2025');
  });
});
