import { DaySummary } from '@/domain/shared/DaySummary';
import { Micronutrients } from '@/domain/shared/Micronutrients';
import { Nutrition } from '@/domain/shared/Nutrition';
import { microWeekBars } from '@/helpers/micronutrients';

const friday = new Date(2026, 10, 13);

const week = [
  new DaySummary(new Date(2026, 10, 9), new Nutrition(1900, 90, 220, 70, new Micronutrients({ caffeine: 200 })), null),
  new DaySummary(new Date(2026, 10, 10), new Nutrition(2100, 95, 240, 75), null),
  new DaySummary(new Date(2026, 10, 11), new Nutrition(1800, 80, 210, 60, new Micronutrients({ caffeine: 100 })), null),
  new DaySummary(new Date(2026, 10, 12), new Nutrition(2000, 90, 230, 70, new Micronutrients({ caffeine: 0 })), null),
  new DaySummary(new Date(2026, 10, 13), new Nutrition(1700, 85, 200, 55, new Micronutrients({ caffeine: 50 })), null),
  new DaySummary(new Date(2026, 10, 14), new Nutrition(0, 0, 0, 0), null),
  new DaySummary(new Date(2026, 10, 15), new Nutrition(0, 0, 0, 0), null),
];

describe('microWeekBars', () => {
  it('draws the largest day of the week at full height', () => {
    const bars = microWeekBars(week, friday, 'caffeine', 18, 2);

    expect(bars[0]).toEqual({ kind: 'known', height: 18 });
  });

  it('scales a day to the largest day of the week', () => {
    const bars = microWeekBars(week, friday, 'caffeine', 18, 2);

    expect(bars[2]).toEqual({ kind: 'known', height: 9 });
  });

  it('draws no bar for a day on which the amount is not known', () => {
    const bars = microWeekBars(week, friday, 'caffeine', 18, 2);

    expect(bars[1]).toEqual({ kind: 'unknown' });
  });

  it('draws a known 0 at the smallest height', () => {
    const bars = microWeekBars(week, friday, 'caffeine', 18, 2);

    expect(bars[3]).toEqual({ kind: 'known', height: 2 });
  });

  it('marks a day after today as still to come', () => {
    const bars = microWeekBars(week, friday, 'caffeine', 18, 2);

    expect(bars[5]).toEqual({ kind: 'future' });
  });

  it('gives each day no bar when no day of the week knows the amount', () => {
    const bars = microWeekBars(week, friday, 'zinc', 18, 2);

    expect(bars.slice(0, 5)).toEqual([
      { kind: 'unknown' },
      { kind: 'unknown' },
      { kind: 'unknown' },
      { kind: 'unknown' },
      { kind: 'unknown' },
    ]);
  });
});
