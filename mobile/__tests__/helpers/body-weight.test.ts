import { WeightEntry } from '@/domain/weight-entry/WeightEntry';
import { WeightTrend } from '@/domain/weight-entry/WeightTrend';
import {
  availableWeightRanges,
  cleanWeightInput,
  earlierLine,
  formatWeight,
  parseWeightInput,
  rangeTitle,
  weightChart,
  weightDays,
  weightSparkline,
} from '@/helpers/body-weight';

const today = new Date(2026, 10, 16);

describe('formatWeight', () => {
  it('shows a weight with one decimal', () => {
    expect(formatWeight(78.1)).toBe('78.1');
  });

  it('shows a whole weight with a decimal too', () => {
    expect(formatWeight(78)).toBe('78.0');
  });
});

describe('cleanWeightInput', () => {
  it('reads a comma as the decimal point', () => {
    expect(cleanWeightInput('78,1')).toBe('78.1');
  });

  it('keeps one decimal', () => {
    expect(cleanWeightInput('78.15')).toBe('78.1');
  });

  it('keeps one decimal point', () => {
    expect(cleanWeightInput('78.1.5')).toBe('78.1');
  });

  it('leaves out anything that is not a digit', () => {
    expect(cleanWeightInput('-7 8')).toBe('78');
  });

  it('puts a 0 before a point typed first', () => {
    expect(cleanWeightInput(',5')).toBe('0.5');
  });

  it('keeps three digits before the point', () => {
    expect(cleanWeightInput('1234')).toBe('123');
  });
});

describe('parseWeightInput', () => {
  it('gives the typed weight', () => {
    expect(parseWeightInput('78,1')).toBe(78.1);
  });

  it('gives the weight when the point has no decimal yet', () => {
    expect(parseWeightInput('78.')).toBe(78);
  });

  it('gives nothing for an empty field', () => {
    expect(parseWeightInput('')).toBeNull();
  });

  it('gives nothing for 0', () => {
    expect(parseWeightInput('0.0')).toBeNull();
  });
});

describe('earlierLine', () => {
  it('names the weight of yesterday', () => {
    const entries = [WeightEntry.restore(new Date(2026, 10, 15), 78.4)];

    expect(earlierLine(entries, today)).toBe('Yesterday 78.4 kg');
  });

  it('names the day of the last weight when yesterday has none', () => {
    const entries = [WeightEntry.restore(new Date(2026, 10, 13), 78.2)];

    expect(earlierLine(entries, today)).toBe('Fri 13 Nov 78.2 kg');
  });

  it('leaves out the weight of today', () => {
    const entries = [WeightEntry.restore(new Date(2026, 10, 15), 78.4), WeightEntry.restore(today, 78.1)];

    expect(earlierLine(entries, today)).toBe('Yesterday 78.4 kg');
  });

  it('gives nothing before the first weight', () => {
    expect(earlierLine([], today)).toBeNull();
  });
});

describe('weightDays', () => {
  it('starts on the first weight when that is within the days', () => {
    const trend = new WeightTrend([WeightEntry.restore(new Date(2026, 10, 14), 78.4)]);

    const days = weightDays(trend, today, 30);

    expect(days.map((day) => day.day)).toEqual([new Date(2026, 10, 14), new Date(2026, 10, 15), today]);
  });

  it('gives each day its weight and its trend, and a skipped day only its trend', () => {
    const trend = new WeightTrend([
      WeightEntry.restore(new Date(2026, 10, 14), 78.4),
      WeightEntry.restore(today, 78.0),
    ]);

    const days = weightDays(trend, today, 30);

    expect(days).toEqual([
      { day: new Date(2026, 10, 14), weight: 78.4, trend: 78.4, isToday: false },
      { day: new Date(2026, 10, 15), weight: null, trend: 78.4, isToday: false },
      { day: today, weight: 78.0, trend: expect.closeTo(78.36, 10), isToday: true },
    ]);
  });

  it('covers the whole stretch when the weights started earlier', () => {
    const trend = new WeightTrend([WeightEntry.restore(new Date(2026, 9, 1), 79)]);

    const days = weightDays(trend, today, 14);

    expect(days[0].day).toEqual(new Date(2026, 10, 3));
  });
});

describe('rangeTitle', () => {
  it('names the whole range when every day of it is shown', () => {
    const trend = new WeightTrend([WeightEntry.restore(new Date(2026, 9, 1), 79)]);

    expect(rangeTitle(weightDays(trend, today, 30), '1M', today)).toBe('Last 30 days');
  });

  it('names the first day when the weights started later', () => {
    const trend = new WeightTrend([WeightEntry.restore(new Date(2026, 10, 2), 79)]);

    expect(rangeTitle(weightDays(trend, today, 30), '1M', today)).toBe('Since 2 Nov');
  });
});

describe('availableWeightRanges', () => {
  it('offers only 1M while every weight is within the last 30 days', () => {
    const entries = [WeightEntry.restore(new Date(2026, 10, 1), 79)];

    expect(availableWeightRanges(entries, today)).toEqual(['1M']);
  });

  it('offers 3M once a weight is older than 30 days', () => {
    const entries = [WeightEntry.restore(new Date(2026, 9, 1), 79)];

    expect(availableWeightRanges(entries, today)).toEqual(['1M', '3M']);
  });

  it('offers 6M when a weight is older than 91 days', () => {
    const entries = [WeightEntry.restore(new Date(2026, 6, 1), 79)];

    expect(availableWeightRanges(entries, today)).toEqual(['1M', '6M']);
  });
});

describe('weightSparkline', () => {
  it('draws a straight line over a skipped day', () => {
    const days = [
      { day: new Date(2026, 10, 14), weight: 79, trend: 79, isToday: false },
      { day: new Date(2026, 10, 15), weight: null, trend: 79, isToday: false },
      { day: today, weight: 78, trend: 78.9, isToday: true },
    ];

    const line = weightSparkline(days, { left: 0, right: 100, top: 0, bottom: 120 });

    expect(line?.line).toBe('M0.0,10.0 L100.0,110.0');
  });

  it('draws nothing without a weight', () => {
    const days = [{ day: today, weight: null, trend: null, isToday: true }];

    expect(weightSparkline(days, { left: 0, right: 100, top: 0, bottom: 120 })).toBeNull();
  });
});

describe('weightChart', () => {
  it('puts lines on the axis every half kg', () => {
    const days = [
      { day: new Date(2026, 10, 15), weight: 79.8, trend: 79.8, isToday: false },
      { day: today, weight: 78.1, trend: 79.6, isToday: true },
    ];

    const chart = weightChart(days, '1M', { left: 0, right: 100, top: 0, bottom: 100 });

    expect(chart.ticks.map((tick) => tick.label)).toEqual(['78', '78.5', '79', '79.5', '80']);
  });
});
