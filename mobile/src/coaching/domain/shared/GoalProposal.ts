export class GoalProposal {
  readonly calories: number;
  readonly protein: number;
  readonly carbs: number;
  readonly fat: number;

  constructor(calories: number, protein: number, carbs: number, fat: number) {
    const values = [calories, protein, carbs, fat];
    if (!values.every(Number.isInteger)) {
      throw new Error('A proposed goal is in whole numbers.');
    }
    if (values.some((value) => value < 0)) {
      throw new Error('A proposed goal is never negative.');
    }
    this.calories = calories;
    this.protein = protein;
    this.carbs = carbs;
    this.fat = fat;
    Object.freeze(this);
  }
}
