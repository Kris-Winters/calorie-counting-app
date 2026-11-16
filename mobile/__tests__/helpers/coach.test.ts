import { ageOn, formatPace, formatWeekSpan, sameGoal } from '@/helpers/coach';

describe('sameGoal', () => {
  it('is the same when the four whole numbers match', () => {
    const goal = { calories: 1815, protein: 156.2, carbs: 161.6, fat: 61 };

    expect(sameGoal({ calories: 1815, protein: 156, carbs: 162, fat: 61 }, goal)).toBe(true);
  });

  it('is not the same when one number differs', () => {
    const goal = { calories: 1815, protein: 156, carbs: 162, fat: 61 };

    expect(sameGoal({ calories: 1735, protein: 156, carbs: 162, fat: 61 }, goal)).toBe(false);
  });

  it('is never the same without a goal', () => {
    expect(sameGoal({ calories: 1815, protein: 156, carbs: 162, fat: 61 }, null)).toBe(false);
  });
});

describe('formatPace', () => {
  it('shows one decimal for a pace in tenths', () => {
    expect(formatPace(0.5)).toBe('0.5');
  });

  it('shows two decimals for a pace between tenths', () => {
    expect(formatPace(0.85)).toBe('0.85');
  });
});

describe('formatWeekSpan', () => {
  it('names the month once inside one month', () => {
    expect(formatWeekSpan(new Date(2026, 10, 16))).toBe('16 – 22 Nov');
  });

  it('names both months when the week crosses one', () => {
    expect(formatWeekSpan(new Date(2026, 10, 30))).toBe('30 Nov – 6 Dec');
  });
});

describe('ageOn', () => {
  it('counts whole years up to today', () => {
    expect(ageOn(new Date(1988, 5, 4), new Date(2026, 10, 16))).toBe(38);
  });
});
