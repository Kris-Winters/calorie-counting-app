import { DaySummary } from '@/domain/shared/DaySummary';
import type { GoalPeriodRepository } from '@/domain/goal-period/GoalPeriodRepository';
import type { ItemDraft } from '@/domain/shared/ItemDraft';
import { Meal } from '@/domain/meal/Meal';
import type { MealId } from '@/domain/meal/MealId';
import type { MealItemId } from '@/domain/meal/MealItemId';
import type { MealRepository } from '@/domain/meal/MealRepository';
import { Nutrition } from '@/domain/shared/Nutrition';
import type { NutritionEstimator } from '@/domain/meal/NutritionEstimator';

export class MealService {
  private readonly repository: MealRepository;
  private readonly estimator: NutritionEstimator;
  private readonly goalPeriodRepository: GoalPeriodRepository;

  constructor(
    repository: MealRepository,
    estimator: NutritionEstimator,
    goalPeriodRepository: GoalPeriodRepository,
  ) {
    this.repository = repository;
    this.estimator = estimator;
    this.goalPeriodRepository = goalPeriodRepository;
  }

  async estimate(description: string): Promise<readonly ItemDraft[]> {
    const trimmed = description.trim();
    if (trimmed === '') {
      throw new Error('Describe what you ate first.');
    }
    return this.estimator.estimate(trimmed);
  }

  async logMeal(eatenAt: Date, items: readonly ItemDraft[]): Promise<Meal> {
    const meal = Meal.log(eatenAt, items);
    await this.repository.save(meal);
    return meal;
  }

  async addItem(
    mealId: MealId,
    name: string,
    nutrition: Nutrition,
    portion: number,
  ): Promise<void> {
    const meal = await this.load(mealId);
    meal.addItem(name, nutrition, portion);
    await this.repository.save(meal);
  }

  async changeItem(
    mealId: MealId,
    itemId: MealItemId,
    name: string,
    nutrition: Nutrition,
    portion: number,
  ): Promise<void> {
    const meal = await this.load(mealId);
    meal.changeItem(itemId, name, nutrition, portion);
    await this.repository.save(meal);
  }

  async removeItem(mealId: MealId, itemId: MealItemId): Promise<void> {
    const meal = await this.load(mealId);
    meal.removeItem(itemId);
    await this.repository.save(meal);
  }

  async changeEatenAt(mealId: MealId, eatenAt: Date): Promise<void> {
    const meal = await this.load(mealId);
    meal.changeEatenAt(eatenAt);
    await this.repository.save(meal);
  }

  async deleteMeal(mealId: MealId): Promise<void> {
    await this.repository.delete(mealId);
  }

  async findMeal(mealId: MealId): Promise<Meal | null> {
    return this.repository.findById(mealId);
  }

  async mealsOfDay(day: Date): Promise<readonly Meal[]> {
    return this.repository.findByDay(day);
  }

  async totalOfDay(day: Date): Promise<Nutrition> {
    const totals = (await this.repository.findByDay(day)).map((meal) => meal.total());
    const sum = (pick: (nutrition: Nutrition) => number) =>
      totals.reduce((total, nutrition) => total + pick(nutrition), 0);
    return new Nutrition(
      sum((n) => n.calories),
      sum((n) => n.protein),
      sum((n) => n.carbs),
      sum((n) => n.fat),
    );
  }

  async weekOverview(day: Date): Promise<readonly DaySummary[]> {
    const daysSinceMonday = (day.getDay() + 6) % 7;
    const days = Array.from(
      { length: 7 },
      (_, i) => new Date(day.getFullYear(), day.getMonth(), day.getDate() - daysSinceMonday + i),
    );
    return Promise.all(
      days.map(async (weekDay) => {
        const period = await this.goalPeriodRepository.findByDay(weekDay);
        return new DaySummary(weekDay, await this.totalOfDay(weekDay), period?.target ?? null);
      }),
    );
  }

  private async load(mealId: MealId): Promise<Meal> {
    const meal = await this.repository.findById(mealId);
    if (meal === null) {
      throw new Error('This meal does not exist anymore.');
    }
    return meal;
  }
}
