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

  it('counts each item of a day at its portion', async () => {
    const service = new MealService(new InMemoryMealRepository(), unusedEstimator, noGoals);
    await service.logMeal(new Date(2026, 10, 14, 19, 0), [
      new ItemDraft(
        'Spaghetti bolognese (large plate, about 450 g)',
        new Nutrition(515, 25, 66, 17),
        0.5,
      ),
      new ItemDraft('Red wine (1 glass, 150 ml)', new Nutrition(125, 0, 4, 0)),
    ]);

    const total = await service.totalOfDay(new Date(2026, 10, 14));

    expect(total).toEqual(new Nutrition(383, 12.5, 37, 8.5));
  });

  it('counts each item at its portion in the week overview', async () => {
    const service = new MealService(new InMemoryMealRepository(), unusedEstimator, noGoals);
    await service.logMeal(new Date(2026, 10, 14, 19, 0), [
      new ItemDraft(
        'Spaghetti bolognese (large plate, about 450 g)',
        new Nutrition(515, 25, 66, 17),
        0.5,
      ),
      new ItemDraft('Red wine (1 glass, 150 ml)', new Nutrition(125, 0, 4, 0)),
    ]);

    const week = await service.weekOverview(new Date(2026, 10, 14));

    expect(week[5].total).toEqual(new Nutrition(383, 12.5, 37, 8.5));
  });

  it('adds an item with its portion to a logged meal', async () => {
    const service = new MealService(new InMemoryMealRepository(), unusedEstimator, noGoals);
    const meal = await service.logMeal(new Date(2026, 10, 14, 19, 0), [
      new ItemDraft('Red wine (1 glass, 150 ml)', new Nutrition(125, 0, 4, 0)),
    ]);

    await service.addItem(
      meal.id,
      'Spaghetti bolognese (large plate, about 450 g)',
      new Nutrition(515, 25, 66, 17),
      0.5,
    );

    const stored = await service.findMeal(meal.id);
    expect(stored?.items[1].portion).toBe(0.5);
  });

  it('changes the portion of an item in a logged meal', async () => {
    const service = new MealService(new InMemoryMealRepository(), unusedEstimator, noGoals);
    const meal = await service.logMeal(new Date(2026, 10, 14, 19, 0), [
      new ItemDraft(
        'Spaghetti bolognese (large plate, about 450 g)',
        new Nutrition(515, 25, 66, 17),
      ),
    ]);

    await service.changeItem(
      meal.id,
      meal.items[0].id,
      'Spaghetti bolognese (large plate, about 450 g)',
      new Nutrition(515, 25, 66, 17),
      1.5,
    );

    const stored = await service.findMeal(meal.id);
    expect(stored?.items[0].portion).toBe(1.5);
  });
});
