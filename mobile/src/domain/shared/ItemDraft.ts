import { multiplyMicros } from './Micronutrients';
import { Nutrition } from './Nutrition';

export class ItemDraft {
  readonly name: string;
  readonly nutrition: Nutrition;
  readonly portion: number;

  constructor(name: string, nutrition: Nutrition, portion = 1) {
    const trimmed = name.trim();
    if (trimmed === '') {
      throw new Error('An item needs a name.');
    }
    if (!Number.isFinite(portion) || portion <= 0) {
      throw new Error('A portion must be above 0.');
    }
    this.name = trimmed;
    this.nutrition = nutrition;
    this.portion = portion;
    Object.freeze(this);
  }

  total(): Nutrition {
    const grams = (value: number) => Math.round(value * this.portion * 1e6) / 1e6;
    const { calories, protein, carbs, fat, micros } = this.nutrition;
    return new Nutrition(
      Math.round(calories * this.portion),
      grams(protein),
      grams(carbs),
      grams(fat),
      multiplyMicros(micros, this.portion),
    );
  }
}
