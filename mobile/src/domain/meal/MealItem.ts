import { Nutrition } from '@/domain/shared/Nutrition';

import { MealItemId } from './MealItemId';

export class MealItem {
  readonly id: MealItemId;
  readonly name: string;
  readonly nutrition: Nutrition;

  constructor(id: MealItemId, name: string, nutrition: Nutrition) {
    const trimmed = name.trim();
    if (trimmed === '') {
      throw new Error('An item needs a name.');
    }
    this.id = id;
    this.name = trimmed;
    this.nutrition = nutrition;
    Object.freeze(this);
  }
}
