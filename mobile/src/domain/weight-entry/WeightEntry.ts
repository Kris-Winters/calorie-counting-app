export class WeightEntry {
  private readonly _day: Date;
  private _weight: number;

  private constructor(day: Date, weight: number) {
    WeightEntry.requireValidDate(day);
    this._day = WeightEntry.dayOf(day);
    this._weight = WeightEntry.kept(weight);
  }

  static log(weight: number, today: Date): WeightEntry {
    return new WeightEntry(today, weight);
  }

  static restore(day: Date, weight: number): WeightEntry {
    return new WeightEntry(day, weight);
  }

  get day(): Date {
    return new Date(this._day.getTime());
  }

  get weight(): number {
    return this._weight;
  }

  changeWeight(weight: number, today: Date): void {
    WeightEntry.requireValidDate(today);
    if (WeightEntry.dayOf(today).getTime() !== this._day.getTime()) {
      throw new Error('Only the weight of today can be changed.');
    }
    this._weight = WeightEntry.kept(weight);
  }

  // A weight is kept in kg with one decimal: 78.14 is kept as 78.1.
  private static kept(weight: number): number {
    const tenths = Math.round(weight * 10) / 10;
    if (!Number.isFinite(tenths) || tenths <= 0) {
      throw new Error('A weight is above 0 kg.');
    }
    return tenths;
  }

  private static dayOf(date: Date): Date {
    return new Date(date.getFullYear(), date.getMonth(), date.getDate());
  }

  private static requireValidDate(date: Date): void {
    if (Number.isNaN(date.getTime())) {
      throw new Error('The day of a weight is not a valid date.');
    }
  }
}
