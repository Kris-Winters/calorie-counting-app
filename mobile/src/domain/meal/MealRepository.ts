import type { Meal } from './Meal';
import type { MealId } from './MealId';

export interface MealRepository {
  save(meal: Meal): Promise<void>;
  findById(id: MealId): Promise<Meal | null>;
  findByDay(day: Date): Promise<readonly Meal[]>;
  findByDays(from: Date, to: Date): Promise<readonly Meal[]>;
  delete(id: MealId): Promise<void>;
}
