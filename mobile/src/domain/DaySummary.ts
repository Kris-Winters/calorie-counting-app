import type { Nutrition } from './Nutrition';

export class DaySummary {
  private readonly _day: Date;
  readonly total: Nutrition;
  readonly goal: Nutrition | null;

  constructor(day: Date, total: Nutrition, goal: Nutrition | null) {
    this._day = new Date(day.getTime());
    this.total = total;
    this.goal = goal;
    Object.freeze(this);
  }

  get day(): Date {
    return new Date(this._day.getTime());
  }
}
