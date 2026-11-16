export class WeightPoint {
  private readonly _day: Date;
  readonly trend: number;

  constructor(day: Date, trend: number) {
    this._day = new Date(day.getFullYear(), day.getMonth(), day.getDate());
    this.trend = trend;
    Object.freeze(this);
  }

  get day(): Date {
    return new Date(this._day.getTime());
  }
}
