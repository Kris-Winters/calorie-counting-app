export class DayIntake {
  private readonly _day: Date;
  readonly calories: number;
  readonly calorieGoal: number | null;

  constructor(day: Date, calories: number, calorieGoal: number | null) {
    this._day = new Date(day.getFullYear(), day.getMonth(), day.getDate());
    this.calories = calories;
    this.calorieGoal = calorieGoal;
    Object.freeze(this);
  }

  get day(): Date {
    return new Date(this._day.getTime());
  }

  underHalfOfGoal(): boolean {
    return this.calorieGoal !== null && this.calories < this.calorieGoal / 2;
  }
}
