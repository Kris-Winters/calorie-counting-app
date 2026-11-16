import type { DayIntake } from './DayIntake';
import type { WeightPoint } from './WeightPoint';

const DAYS = 21;
const LEAST_COUNTED_DAYS = 14;
const LEAST_WEIGH_INS = 6;
const KCAL_PER_KG = 7700;
const LARGEST_STEP = 150;

// Three weeks of counted days and weigh-ins, with the expenditure they show.
export class ExpenditureMeasurement {
  readonly countedDays: readonly DayIntake[];
  readonly weighIns: readonly WeightPoint[];
  readonly trendBefore: number | null;

  constructor(countedDays: readonly DayIntake[], weighIns: readonly WeightPoint[], trendBefore: number | null) {
    this.countedDays = Object.freeze([...countedDays]);
    this.weighIns = Object.freeze([...weighIns].sort((a, b) => a.day.getTime() - b.day.getTime()));
    this.trendBefore = trendBefore;
    Object.freeze(this);
  }

  // The average kcal of the counted days, minus the change of the weight trend over the 21 days in kcal a day.
  measured(): number | null {
    if (this.countedDays.length < LEAST_COUNTED_DAYS || this.weighIns.length < LEAST_WEIGH_INS) {
      return null;
    }
    const eaten = this.countedDays.reduce((sum, day) => sum + day.calories, 0) / this.countedDays.length;
    const start = this.trendBefore ?? this.weighIns[0].trend;
    const change = this.weighIns[this.weighIns.length - 1].trend - start;
    return Math.round(eaten - (change * KCAL_PER_KG) / DAYS);
  }

  adjust(expenditure: number): number {
    const measured = this.measured();
    if (measured === null) return expenditure;
    const step = Math.max(-LARGEST_STEP, Math.min(LARGEST_STEP, measured - expenditure));
    return expenditure + step;
  }
}
