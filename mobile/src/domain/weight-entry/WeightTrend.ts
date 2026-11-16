import type { WeightEntry } from './WeightEntry';

const STEP = 0.1;

export class WeightTrend {
  readonly entries: readonly WeightEntry[];

  constructor(entries: readonly WeightEntry[]) {
    this.entries = Object.freeze([...entries].sort((a, b) => a.day.getTime() - b.day.getTime()));
    Object.freeze(this);
  }

  // The first weight starts the trend. Each later weight moves it 10% of the way towards that weight;
  // a day without a weight leaves it where it was.
  trendOn(day: Date): number | null {
    const end = new Date(day.getFullYear(), day.getMonth(), day.getDate()).getTime();
    if (Number.isNaN(end)) {
      throw new Error('The day to read the trend on is not a valid date.');
    }
    let trend: number | null = null;
    for (const entry of this.entries) {
      if (entry.day.getTime() > end) break;
      trend = trend === null ? entry.weight : trend + STEP * (entry.weight - trend);
    }
    return trend;
  }
}
