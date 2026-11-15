import { randomUUID } from 'expo-crypto';

import { ItemDraft } from '@/domain/shared/ItemDraft';
import { addUpMicros } from '@/domain/shared/Micronutrients';
import { Nutrition } from '@/domain/shared/Nutrition';

import { MealId } from './MealId';
import { MealItem } from './MealItem';
import { MealItemId } from './MealItemId';

export class Meal {
  readonly id: MealId;
  private _eatenAt: Date;
  private _items: readonly MealItem[];

  private constructor(id: MealId, eatenAt: Date, items: readonly MealItem[]) {
    this.id = id;
    this._eatenAt = new Date(eatenAt.getTime());
    this._items = Object.freeze([...items]);
  }

  static log(eatenAt: Date, drafts: readonly ItemDraft[]): Meal {
    Meal.requireItems(drafts.length);
    Meal.requireValidDate(eatenAt);
    const items = drafts.map(
      (draft) =>
        new MealItem(new MealItemId(randomUUID()), draft.name, draft.nutrition, draft.portion),
    );
    return new Meal(new MealId(randomUUID()), eatenAt, items);
  }

  static restore(id: MealId, eatenAt: Date, items: readonly MealItem[]): Meal {
    Meal.requireItems(items.length);
    Meal.requireValidDate(eatenAt);
    const ids = new Set(items.map((item) => item.id.value));
    if (ids.size !== items.length) {
      throw new Error('Each item in a meal needs its own id.');
    }
    return new Meal(id, eatenAt, items);
  }

  get eatenAt(): Date {
    return new Date(this._eatenAt.getTime());
  }

  get items(): readonly MealItem[] {
    return this._items;
  }

  addItem(name: string, nutrition: Nutrition, portion: number): void {
    const item = new MealItem(new MealItemId(randomUUID()), name, nutrition, portion);
    this._items = Object.freeze([...this._items, item]);
  }

  changeItem(itemId: MealItemId, name: string, nutrition: Nutrition, portion: number): void {
    const index = this.indexOf(itemId);
    const item = new MealItem(this._items[index].id, name, nutrition, portion);
    this._items = Object.freeze(this._items.map((current, i) => (i === index ? item : current)));
  }

  removeItem(itemId: MealItemId): void {
    const index = this.indexOf(itemId);
    Meal.requireItems(this._items.length - 1);
    this._items = Object.freeze(this._items.filter((_, i) => i !== index));
  }

  changeEatenAt(eatenAt: Date): void {
    Meal.requireValidDate(eatenAt);
    this._eatenAt = new Date(eatenAt.getTime());
  }

  total(): Nutrition {
    const totals = this._items.map((item) => item.total());
    const sum = (pick: (nutrition: Nutrition) => number) =>
      totals.reduce((total, nutrition) => total + pick(nutrition), 0);
    return new Nutrition(
      sum((n) => n.calories),
      sum((n) => n.protein),
      sum((n) => n.carbs),
      sum((n) => n.fat),
      addUpMicros(totals.map((nutrition) => nutrition.micros)),
    );
  }

  private indexOf(itemId: MealItemId): number {
    const index = this._items.findIndex((item) => item.id.value === itemId.value);
    if (index === -1) {
      throw new Error('That item is not part of this meal.');
    }
    return index;
  }

  private static requireItems(count: number): void {
    if (count < 1) {
      throw new Error('A meal needs at least one item. To remove everything, delete the meal.');
    }
  }

  private static requireValidDate(eatenAt: Date): void {
    if (Number.isNaN(eatenAt.getTime())) {
      throw new Error('The time the meal was eaten is not a valid date.');
    }
  }
}
