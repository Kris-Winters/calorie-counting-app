import { MealService } from '@/application/MealService';
import type { GoalPeriodRepository } from '@/domain/goal-period/GoalPeriodRepository';
import type { Meal } from '@/domain/meal/Meal';
import type { MealId } from '@/domain/meal/MealId';
import type { MealRepository } from '@/domain/meal/MealRepository';
import type { NutritionEstimator } from '@/domain/meal/NutritionEstimator';
import { ItemDraft } from '@/domain/shared/ItemDraft';
import { Nutrition } from '@/domain/shared/Nutrition';

class InMemoryMealRepository implements MealRepository {
  private readonly meals = new Map<string, Meal>();

  async save(meal: Meal): Promise<void> {
    this.meals.set(meal.id.value, meal);
  }

  async findById(id: MealId): Promise<Meal | null> {
    return this.meals.get(id.value) ?? null;
  }

  async findByDay(day: Date): Promise<readonly Meal[]> {
    return [...this.meals.values()].filter(
      (meal) => meal.eatenAt.toDateString() === day.toDateString(),
    );
  }

  async delete(id: MealId): Promise<void> {
    this.meals.delete(id.value);
  }
}

const unusedEstimator: NutritionEstimator = { estimate: async () => [] };
const noGoals: GoalPeriodRepository = { save: async () => {}, findByDay: async () => null };

describe('MealService', () => {
  it('adds up the meals of a day', async () => {
    const service = new MealService(new InMemoryMealRepository(), unusedEstimator, noGoals);
    await service.logMeal(new Date(2026, 10, 13, 19, 0), [
      new ItemDraft('Pizza margherita', new Nutrition(800, 30, 100, 28)),
    ]);
    await service.logMeal(new Date(2026, 10, 14, 8, 0), [
      new ItemDraft('Chicken wrap large', new Nutrition(530, 34, 55, 19)),
    ]);
    await service.logMeal(new Date(2026, 10, 14, 13, 0), [
      new ItemDraft('Banana', new Nutrition(105, 1, 27, 0)),
    ]);

    const total = await service.totalOfDay(new Date(2026, 10, 14));

    expect(total).toEqual(new Nutrition(635, 35, 82, 19));
  });
});
