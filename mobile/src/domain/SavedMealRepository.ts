import type { SavedMeal } from './SavedMeal';
import type { SavedMealId } from './SavedMealId';

export interface SavedMealRepository {
  save(savedMeal: SavedMeal): Promise<void>;
  findById(id: SavedMealId): Promise<SavedMeal | null>;
  findAll(): Promise<readonly SavedMeal[]>;
  delete(id: SavedMealId): Promise<void>;
}
