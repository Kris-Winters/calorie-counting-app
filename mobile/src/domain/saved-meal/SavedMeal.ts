import { randomUUID } from 'expo-crypto';

import type { ItemDraft } from '@/domain/shared/ItemDraft';

import { SavedMealId } from './SavedMealId';

export class SavedMeal {
  readonly id: SavedMealId;
  private _name: string;
  private _items: readonly ItemDraft[];

  private constructor(id: SavedMealId, name: string, items: readonly ItemDraft[]) {
    this.id = id;
    this._name = SavedMeal.requireName(name);
    SavedMeal.requireItems(items.length);
    this._items = Object.freeze([...items]);
  }

  static create(name: string, items: readonly ItemDraft[]): SavedMeal {
    return new SavedMeal(new SavedMealId(randomUUID()), name, items);
  }

  static restore(id: SavedMealId, name: string, items: readonly ItemDraft[]): SavedMeal {
    return new SavedMeal(id, name, items);
  }

  get name(): string {
    return this._name;
  }

  get items(): readonly ItemDraft[] {
    return this._items;
  }

  rename(name: string): void {
    this._name = SavedMeal.requireName(name);
  }

  changeItems(items: readonly ItemDraft[]): void {
    SavedMeal.requireItems(items.length);
    this._items = Object.freeze([...items]);
  }

  private static requireName(name: string): string {
    const trimmed = name.trim();
    if (trimmed === '') {
      throw new Error('A saved meal needs a name.');
    }
    return trimmed;
  }

  private static requireItems(count: number): void {
    if (count < 1) {
      throw new Error('A saved meal needs at least one item. To remove everything, delete the saved meal.');
    }
  }
}
