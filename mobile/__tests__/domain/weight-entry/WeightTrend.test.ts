import { WeightEntry } from '@/domain/weight-entry/WeightEntry';
import { WeightTrend } from '@/domain/weight-entry/WeightTrend';

describe('WeightTrend', () => {
  it('starts at the first weight', () => {
    const trend = new WeightTrend([WeightEntry.restore(new Date(2026, 10, 14), 78.4)]);

    expect(trend.trendOn(new Date(2026, 10, 14))).toBe(78.4);
  });

  it('has no trend on a day before the first weight', () => {
    const trend = new WeightTrend([WeightEntry.restore(new Date(2026, 10, 14), 78.4)]);

    expect(trend.trendOn(new Date(2026, 10, 13))).toBeNull();
  });

  it('has no trend without weights', () => {
    const trend = new WeightTrend([]);

    expect(trend.trendOn(new Date(2026, 10, 14))).toBeNull();
  });

  it('moves 10% of the way to the next weight', () => {
    const trend = new WeightTrend([
      WeightEntry.restore(new Date(2026, 10, 14), 78.4),
      WeightEntry.restore(new Date(2026, 10, 15), 78.0),
    ]);

    expect(trend.trendOn(new Date(2026, 10, 15))).toBeCloseTo(78.36, 10);
  });

  it('stays where it was on a day without a weight', () => {
    const trend = new WeightTrend([
      WeightEntry.restore(new Date(2026, 10, 14), 78.4),
      WeightEntry.restore(new Date(2026, 10, 15), 78.0),
    ]);

    expect(trend.trendOn(new Date(2026, 10, 16))).toBeCloseTo(78.36, 10);
  });

  it('moves 10% after skipped days, however long the gap was', () => {
    const trend = new WeightTrend([
      WeightEntry.restore(new Date(2026, 10, 1), 78.4),
      WeightEntry.restore(new Date(2026, 10, 15), 78.0),
    ]);

    expect(trend.trendOn(new Date(2026, 10, 15))).toBeCloseTo(78.36, 10);
  });

  it('counts the weights in the order of their days', () => {
    const trend = new WeightTrend([
      WeightEntry.restore(new Date(2026, 10, 15), 78.0),
      WeightEntry.restore(new Date(2026, 10, 14), 78.4),
    ]);

    expect(trend.trendOn(new Date(2026, 10, 15))).toBeCloseTo(78.36, 10);
  });

  it('leaves out a weight of a later day', () => {
    const trend = new WeightTrend([
      WeightEntry.restore(new Date(2026, 10, 14), 78.4),
      WeightEntry.restore(new Date(2026, 10, 15), 78.0),
    ]);

    expect(trend.trendOn(new Date(2026, 10, 14, 23, 59))).toBe(78.4);
  });

  it('gives its weights sorted by day', () => {
    const trend = new WeightTrend([
      WeightEntry.restore(new Date(2026, 10, 15), 78.0),
      WeightEntry.restore(new Date(2026, 10, 14), 78.4),
    ]);

    expect(trend.entries.map((entry) => entry.weight)).toEqual([78.4, 78.0]);
  });
});
