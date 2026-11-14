import { DaySummary } from '@/domain/shared/DaySummary';
import { Nutrition } from '@/domain/shared/Nutrition';

describe('DaySummary', () => {
  it('keeps its day when the date it was made from changes later', () => {
    const date = new Date(2026, 10, 14);
    const summary = new DaySummary(date, new Nutrition(1610, 107, 170, 62), null);

    date.setDate(15);

    expect(summary.day).toEqual(new Date(2026, 10, 14));
  });
});
