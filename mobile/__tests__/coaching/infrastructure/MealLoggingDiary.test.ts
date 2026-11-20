import { GoalService } from '@/application/GoalService';
import { MealService } from '@/application/MealService';
import { WeightService } from '@/application/WeightService';
import { DayIntake } from '@/coaching/domain/shared/DayIntake';
import { GoalProposal } from '@/coaching/domain/shared/GoalProposal';
import { WeightPoint } from '@/coaching/domain/shared/WeightPoint';
import { MealLoggingDiary } from '@/coaching/infrastructure/MealLoggingDiary';
import { GoalPeriod } from '@/domain/goal-period/GoalPeriod';
import type { GoalPeriodRepository } from '@/domain/goal-period/GoalPeriodRepository';
import type { Meal } from '@/domain/meal/Meal';
import type { MealId } from '@/domain/meal/MealId';
import type { MealRepository } from '@/domain/meal/MealRepository';
import type { NutritionEstimator } from '@/domain/meal/NutritionEstimator';
import { ItemDraft } from '@/domain/shared/ItemDraft';
import { Nutrition } from '@/domain/shared/Nutrition';
import { WeightEntry } from '@/domain/weight-entry/WeightEntry';
import type { WeightEntryRepository } from '@/domain/weight-entry/WeightEntryRepository';

class InMemoryMealRepository implements MealRepository {
  private readonly meals = new Map<string, Meal>();

  async save(meal: Meal): Promise<void> {
    this.meals.set(meal.id.value, meal);
  }

  async findById(id: MealId): Promise<Meal | null> {
    return this.meals.get(id.value) ?? null;
  }

  async findByDay(day: Date): Promise<readonly Meal[]> {
    return [...this.meals.values()].filter((meal) => meal.eatenAt.toDateString() === day.toDateString());
  }

  async findByDays(from: Date, to: Date): Promise<readonly Meal[]> {
    const start = new Date(from.getFullYear(), from.getMonth(), from.getDate());
    const end = new Date(to.getFullYear(), to.getMonth(), to.getDate() + 1);
    return [...this.meals.values()].filter((meal) => meal.eatenAt >= start && meal.eatenAt < end);
  }

  async delete(id: MealId): Promise<void> {
    this.meals.delete(id.value);
  }
}

class InMemoryGoalPeriodRepository implements GoalPeriodRepository {
  private readonly periods = new Map<number, GoalPeriod>();

  async save(period: GoalPeriod): Promise<void> {
    this.periods.set(period.startsOn.getTime(), period);
  }

  async findByDay(day: Date): Promise<GoalPeriod | null> {
    const started = (await this.findAll()).filter((period) => period.startsOn <= day);
    return started[started.length - 1] ?? null;
  }

  async findAll(): Promise<readonly GoalPeriod[]> {
    return [...this.periods.values()].sort((a, b) => a.startsOn.getTime() - b.startsOn.getTime());
  }
}

class InMemoryWeightEntryRepository implements WeightEntryRepository {
  private readonly entries = new Map<string, WeightEntry>();

  async save(entry: WeightEntry): Promise<void> {
    this.entries.set(entry.day.toDateString(), entry);
  }

  async findByDay(day: Date): Promise<WeightEntry | null> {
    return this.entries.get(day.toDateString()) ?? null;
  }

  async findAll(): Promise<readonly WeightEntry[]> {
    return [...this.entries.values()].sort((a, b) => a.day.getTime() - b.day.getTime());
  }
}

const unusedEstimator: NutritionEstimator = {
  estimate: async () => [],
  estimatePhoto: async () => [],
  readLabel: async () => {
    throw new Error('Reading a label is not used in these tests.');
  },
};

function diaryWith(goals: GoalPeriodRepository, weights: WeightEntryRepository) {
  const meals = new MealService(new InMemoryMealRepository(), unusedEstimator, goals);
  return {
    meals,
    diary: new MealLoggingDiary(meals, new WeightService(weights), new GoalService(goals)),
  };
}

describe('MealLoggingDiary', () => {
  it('gives each logged day with its kcal and its kcal goal, and leaves out a day with nothing logged', async () => {
    const goals = new InMemoryGoalPeriodRepository();
    await goals.save(GoalPeriod.start(new Date(2026, 10, 17), new Nutrition(1815, 156, 162, 61)));
    const { meals, diary } = diaryWith(goals, new InMemoryWeightEntryRepository());
    await meals.logMeal(new Date(2026, 10, 16, 12, 0), [new ItemDraft('Pasta', new Nutrition(700, 25, 90, 20))]);
    await meals.logMeal(new Date(2026, 10, 18, 12, 0), [new ItemDraft('Soup', new Nutrition(640, 20, 60, 30))]);

    const days = await diary.daysBetween(new Date(2026, 10, 16), new Date(2026, 10, 18));

    expect(days).toEqual([
      new DayIntake(new Date(2026, 10, 16), 700, null),
      new DayIntake(new Date(2026, 10, 18), 640, 1815),
    ]);
  });

  it('gives each weigh-in in the stretch with the weight trend on it', async () => {
    const weights = new InMemoryWeightEntryRepository();
    await weights.save(WeightEntry.restore(new Date(2026, 10, 15), 78.4));
    await weights.save(WeightEntry.restore(new Date(2026, 10, 16), 78.0));
    await weights.save(WeightEntry.restore(new Date(2026, 10, 20), 77.4));
    const { diary } = diaryWith(new InMemoryGoalPeriodRepository(), weights);

    const points = await diary.weighInsBetween(new Date(2026, 10, 16), new Date(2026, 10, 19));

    expect(points).toEqual([new WeightPoint(new Date(2026, 10, 16), 78.36)]);
  });

  it('gives no trend before the first weight', async () => {
    const weights = new InMemoryWeightEntryRepository();
    await weights.save(WeightEntry.restore(new Date(2026, 10, 16), 78.0));
    const { diary } = diaryWith(new InMemoryGoalPeriodRepository(), weights);

    expect(await diary.trendOn(new Date(2026, 10, 15))).toBeNull();
  });

  it('logs a weight as the weight of today', async () => {
    const weights = new InMemoryWeightEntryRepository();
    const { diary } = diaryWith(new InMemoryGoalPeriodRepository(), weights);

    await diary.logWeight(78);

    expect(await diary.trendOn(new Date())).toBe(78);
  });

  it('sets an accepted proposal as the goal from today, without micronutrients', async () => {
    const goals = new InMemoryGoalPeriodRepository();
    const { diary } = diaryWith(goals, new InMemoryWeightEntryRepository());

    await diary.setGoal(new GoalProposal(1815, 156, 162, 61));

    expect((await goals.findByDay(new Date()))?.target).toEqual(new Nutrition(1815, 156, 162, 61));
  });
});
