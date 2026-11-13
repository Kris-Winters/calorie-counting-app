import { Nutrition } from './Nutrition';

export class ItemDraft {
  readonly name: string;
  readonly nutrition: Nutrition;

  constructor(name: string, nutrition: Nutrition) {
    const trimmed = name.trim();
    if (trimmed === '') {
      throw new Error('An item needs a name.');
    }
    this.name = trimmed;
    this.nutrition = nutrition;
    Object.freeze(this);
  }
}
