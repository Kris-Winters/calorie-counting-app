import { randomUUID } from 'expo-crypto';

import { ItemDraft } from './ItemDraft';
import { MealId } from './MealId';
import { MealItem } from './MealItem';
import { MealItemId } from './MealItemId';
import { Nutrition } from './Nutrition';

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
    Meal.requireNotInFuture(eatenAt);
    const items = drafts.map(
      (draft) => new MealItem(new MealItemId(randomUUID()), draft.name, draft.nutrition),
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

  addItem(name: string, nutrition: Nutrition): void {
    const item = new MealItem(new MealItemId(randomUUID()), name, nutrition);
    this._items = Object.freeze([...this._items, item]);
  }

  changeItem(itemId: MealItemId, name: string, nutrition: Nutrition): void {
    const index = this.indexOf(itemId);
    const item = new MealItem(this._items[index].id, name, nutrition);
    this._items = Object.freeze(this._items.map((current, i) => (i === index ? item : current)));
  }

  removeItem(itemId: MealItemId): void {
    const index = this.indexOf(itemId);
    Meal.requireItems(this._items.length - 1);
    this._items = Object.freeze(this._items.filter((_, i) => i !== index));
  }

  changeEatenAt(eatenAt: Date): void {
    Meal.requireNotInFuture(eatenAt);
    this._eatenAt = new Date(eatenAt.getTime());
  }

  total(): Nutrition {
    return new Nutrition(
      this.sum((n) => n.calories),
      this.sum((n) => n.protein),
      this.sum((n) => n.carbs),
      this.sum((n) => n.fat),
    );
  }

  private sum(pick: (nutrition: Nutrition) => number): number {
    return this._items.reduce((total, item) => total + pick(item.nutrition), 0);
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

  private static requireNotInFuture(eatenAt: Date): void {
    Meal.requireValidDate(eatenAt);
    if (eatenAt.getTime() > Date.now()) {
      throw new Error('The time the meal was eaten cannot be in the future.');
    }
  }
}
