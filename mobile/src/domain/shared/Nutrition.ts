export class Nutrition {
  readonly calories: number;
  readonly protein: number;
  readonly carbs: number;
  readonly fat: number;

  constructor(calories: number, protein: number, carbs: number, fat: number) {
    const values = [calories, protein, carbs, fat];
    if (!values.every(Number.isFinite)) {
      throw new Error('Calories, protein, carbs and fat must be numbers.');
    }
    if (values.some((value) => value < 0)) {
      throw new Error('Calories, protein, carbs and fat cannot be negative.');
    }
    if (!Number.isInteger(calories)) {
      throw new Error('Calories must be a whole number.');
    }
    this.calories = calories;
    this.protein = protein;
    this.carbs = carbs;
    this.fat = fat;
    Object.freeze(this);
  }
}
