import { MealService } from '@/application/MealService';
import { GoalPeriod } from '@/domain/goal-period/GoalPeriod';
import type { GoalPeriodRepository } from '@/domain/goal-period/GoalPeriodRepository';
import { CaffeineDose } from '@/domain/meal/CaffeineDose';
import type { Meal } from '@/domain/meal/Meal';
import type { MealId } from '@/domain/meal/MealId';
import type { MealRepository } from '@/domain/meal/MealRepository';
import type { Image, NutritionEstimator } from '@/domain/meal/NutritionEstimator';
import type { Product } from '@/domain/product/Product';
import { ItemDraft } from '@/domain/shared/ItemDraft';
import { Micronutrients } from '@/domain/shared/Micronutrients';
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

  async findByDays(from: Date, to: Date): Promise<readonly Meal[]> {
    const start = new Date(from.getFullYear(), from.getMonth(), from.getDate());
    const end = new Date(to.getFullYear(), to.getMonth(), to.getDate() + 1);
    return [...this.meals.values()].filter(
      (meal) => meal.eatenAt >= start && meal.eatenAt < end,
    );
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
    return [...this.periods.values()].sort(
      (a, b) => a.startsOn.getTime() - b.startsOn.getTime(),
    );
  }
}

const unusedEstimator: NutritionEstimator = {
  estimate: async () => [],
  estimatePhoto: async () => [],
  readLabel: async () => {
    throw new Error('Reading a label is not used in these tests.');
  },
};
class NoteEcho implements NutritionEstimator {
  async estimate(): Promise<readonly ItemDraft[]> {
    return [];
  }

  async estimatePhoto(_photo: Image, note: string): Promise<readonly ItemDraft[]> {
    return [new ItemDraft(`Butter, as the note says: "${note}"`, new Nutrition(102, 0, 0, 12))];
  }

  async readLabel(): Promise<Product> {
    throw new Error('Reading a label is not used in these tests.');
  }
}

const noGoals: GoalPeriodRepository = {
  save: async () => {},
  findByDay: async () => null,
  findAll: async () => [],
};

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

  it('gives the days overview a summary for each day from the first to the last, oldest first', async () => {
    const service = new MealService(new InMemoryMealRepository(), unusedEstimator, noGoals);

    const days = await service.daysOverview(new Date(2026, 10, 10), new Date(2026, 10, 12));

    expect(days.map((summary) => summary.day)).toEqual([
      new Date(2026, 10, 10),
      new Date(2026, 10, 11),
      new Date(2026, 10, 12),
    ]);
  });

  it('gives a day without meals a total of zero in the days overview', async () => {
    const service = new MealService(new InMemoryMealRepository(), unusedEstimator, noGoals);
    await service.logMeal(new Date(2026, 10, 10, 12, 30), [
      new ItemDraft('Chicken wrap large', new Nutrition(530, 34, 55, 19)),
    ]);

    const days = await service.daysOverview(new Date(2026, 10, 10), new Date(2026, 10, 11));

    expect(days[1].total).toEqual(new Nutrition(0, 0, 0, 0));
  });

  it('adds up the meals of a day in the days overview', async () => {
    const service = new MealService(new InMemoryMealRepository(), unusedEstimator, noGoals);
    await service.logMeal(new Date(2026, 10, 11, 8, 0), [
      new ItemDraft('Chicken wrap large', new Nutrition(530, 34, 55, 19)),
    ]);
    await service.logMeal(new Date(2026, 10, 11, 13, 0), [
      new ItemDraft('Banana', new Nutrition(105, 1, 27, 0)),
    ]);

    const days = await service.daysOverview(new Date(2026, 10, 10), new Date(2026, 10, 12));

    expect(days[1].total).toEqual(new Nutrition(635, 35, 82, 19));
  });

  it('gives each day of the days overview the goal that held on it', async () => {
    const goals = new InMemoryGoalPeriodRepository();
    await goals.save(GoalPeriod.start(new Date(2026, 10, 10), new Nutrition(2200, 140, 200, 70)));
    await goals.save(GoalPeriod.start(new Date(2026, 10, 12), new Nutrition(2000, 150, 180, 60)));
    const service = new MealService(new InMemoryMealRepository(), unusedEstimator, goals);

    const days = await service.daysOverview(new Date(2026, 10, 11), new Date(2026, 10, 13));

    expect(days.map((summary) => summary.goal)).toEqual([
      new Nutrition(2200, 140, 200, 70),
      new Nutrition(2000, 150, 180, 60),
      new Nutrition(2000, 150, 180, 60),
    ]);
  });

  it('gives no goal to a day before the first goal in the days overview', async () => {
    const goals = new InMemoryGoalPeriodRepository();
    await goals.save(GoalPeriod.start(new Date(2026, 10, 12), new Nutrition(2200, 140, 200, 70)));
    const service = new MealService(new InMemoryMealRepository(), unusedEstimator, goals);

    const days = await service.daysOverview(new Date(2026, 10, 11), new Date(2026, 10, 12));

    expect(days.map((summary) => summary.goal)).toEqual([
      null,
      new Nutrition(2200, 140, 200, 70),
    ]);
  });

  it('gives no goal to the days from a period without a target in the days overview', async () => {
    const goals = new InMemoryGoalPeriodRepository();
    await goals.save(GoalPeriod.start(new Date(2026, 10, 10), new Nutrition(2200, 140, 200, 70)));
    await goals.save(GoalPeriod.start(new Date(2026, 10, 12), null));
    const service = new MealService(new InMemoryMealRepository(), unusedEstimator, goals);

    const days = await service.daysOverview(new Date(2026, 10, 11), new Date(2026, 10, 13));

    expect(days.map((summary) => summary.goal)).toEqual([
      new Nutrition(2200, 140, 200, 70),
      null,
      null,
    ]);
  });

  it('counts a meal late on the last day of the days overview', async () => {
    const service = new MealService(new InMemoryMealRepository(), unusedEstimator, noGoals);
    await service.logMeal(new Date(2026, 10, 12, 23, 30), [
      new ItemDraft('Banana', new Nutrition(105, 1, 27, 0)),
    ]);

    const days = await service.daysOverview(new Date(2026, 10, 10), new Date(2026, 10, 12));

    expect(days[2].total).toEqual(new Nutrition(105, 1, 27, 0));
  });

  it('does not count a meal on the day after the last day of the days overview', async () => {
    const service = new MealService(new InMemoryMealRepository(), unusedEstimator, noGoals);
    await service.logMeal(new Date(2026, 10, 13, 0, 15), [
      new ItemDraft('Banana', new Nutrition(105, 1, 27, 0)),
    ]);

    const days = await service.daysOverview(new Date(2026, 10, 10), new Date(2026, 10, 12));

    expect(days[2].total).toEqual(new Nutrition(0, 0, 0, 0));
  });

  it('counts the whole first day of the days overview when it is given with a time', async () => {
    const service = new MealService(new InMemoryMealRepository(), unusedEstimator, noGoals);
    await service.logMeal(new Date(2026, 10, 10, 8, 0), [
      new ItemDraft('Banana', new Nutrition(105, 1, 27, 0)),
    ]);

    const days = await service.daysOverview(new Date(2026, 10, 10, 18, 0), new Date(2026, 10, 11));

    expect(days[0].total).toEqual(new Nutrition(105, 1, 27, 0));
  });

  it('adds up the known micronutrients of the meals of a day', async () => {
    const service = new MealService(new InMemoryMealRepository(), unusedEstimator, noGoals);
    await service.logMeal(new Date(2026, 10, 14, 8, 10), [
      new ItemDraft('Coffee (1 cup)', new Nutrition(2, 0.3, 0, 0, new Micronutrients({ caffeine: 95 }))),
    ]);
    await service.logMeal(new Date(2026, 10, 14, 15, 0), [
      new ItemDraft('Coffee (1 cup)', new Nutrition(2, 0.3, 0, 0, new Micronutrients({ caffeine: 95 }))),
      new ItemDraft('Stew at a friend’s house', new Nutrition(650, 40, 45, 30)),
    ]);

    const total = await service.totalOfDay(new Date(2026, 10, 14));

    expect(total.micros.caffeine).toBe(190);
  });

  it('leaves a micronutrient of a day empty when no meal knows it', async () => {
    const service = new MealService(new InMemoryMealRepository(), unusedEstimator, noGoals);
    await service.logMeal(new Date(2026, 10, 14, 19, 0), [
      new ItemDraft('Stew at a friend’s house', new Nutrition(650, 40, 45, 30)),
    ]);

    const total = await service.totalOfDay(new Date(2026, 10, 14));

    expect(total.micros.iron).toBeNull();
  });

  it('keeps a known 0 in the total of a day', async () => {
    const service = new MealService(new InMemoryMealRepository(), unusedEstimator, noGoals);
    await service.logMeal(new Date(2026, 10, 14, 12, 45), [
      new ItemDraft('Apple (1 medium)', new Nutrition(95, 0.5, 25, 0.3, new Micronutrients({ caffeine: 0 }))),
    ]);

    const total = await service.totalOfDay(new Date(2026, 10, 14));

    expect(total.micros.caffeine).toBe(0);
  });

  it('gives each day of the week overview the micronutrients of its meals, at their portions', async () => {
    const service = new MealService(new InMemoryMealRepository(), unusedEstimator, noGoals);
    await service.logMeal(new Date(2026, 10, 13, 12, 0), [
      new ItemDraft(
        'Apple (1 medium)',
        new Nutrition(95, 0.5, 25, 0.3, new Micronutrients({ fibre: 4.4 })),
        0.5,
      ),
    ]);

    const week = await service.weekOverview(new Date(2026, 10, 14));

    expect(week[4].total.micros.fibre).toBe(2.2);
  });
  it('makes the caffeine curve of a day from its meals with known caffeine', async () => {
    const service = new MealService(new InMemoryMealRepository(), unusedEstimator, noGoals);
    await service.logMeal(new Date(2026, 10, 14, 8, 10), [
      new ItemDraft('Coffee (1 cup)', new Nutrition(2, 0, 0, 0, new Micronutrients({ caffeine: 95 }))),
    ]);
    await service.logMeal(new Date(2026, 10, 14, 12, 45), [
      new ItemDraft('Chicken wrap (1 large)', new Nutrition(530, 32, 52, 21)),
    ]);

    const curve = await service.caffeineCurve(new Date(2026, 10, 14));

    expect(curve.doses).toEqual([new CaffeineDose(new Date(2026, 10, 14, 8, 10), 95)]);
  });

  it('counts a dose from two days before in the caffeine curve of a day', async () => {
    const service = new MealService(new InMemoryMealRepository(), unusedEstimator, noGoals);
    await service.logMeal(new Date(2026, 10, 12, 0, 0), [
      new ItemDraft('Espresso (1 cup)', new Nutrition(2, 0, 0, 0, new Micronutrients({ caffeine: 65 }))),
    ]);

    const curve = await service.caffeineCurve(new Date(2026, 10, 14));

    expect(curve.doses).toEqual([new CaffeineDose(new Date(2026, 10, 12, 0, 0), 65)]);
  });

  it('leaves a dose from three days before out of the caffeine curve of a day', async () => {
    const service = new MealService(new InMemoryMealRepository(), unusedEstimator, noGoals);
    await service.logMeal(new Date(2026, 10, 11, 23, 59), [
      new ItemDraft('Espresso (1 cup)', new Nutrition(2, 0, 0, 0, new Micronutrients({ caffeine: 65 }))),
    ]);

    const curve = await service.caffeineCurve(new Date(2026, 10, 14));

    expect(curve.doses).toEqual([]);
  });

  it('counts a dose that is logged ahead for the next day in the caffeine curve of a day', async () => {
    const service = new MealService(new InMemoryMealRepository(), unusedEstimator, noGoals);
    await service.logMeal(new Date(2026, 10, 15, 0, 30), [
      new ItemDraft('Cola (1 can)', new Nutrition(139, 0, 35, 0, new Micronutrients({ caffeine: 32 }))),
    ]);

    const curve = await service.caffeineCurve(new Date(2026, 10, 14));

    expect(curve.doses).toEqual([new CaffeineDose(new Date(2026, 10, 15, 0, 30), 32)]);
  });

  it('passes the note of a photo on without the spaces around it', async () => {
    const service = new MealService(new InMemoryMealRepository(), new NoteEcho(), noGoals);
    const photo: Image = { base64: 'aGVsbG8=', mediaType: 'image/jpeg' };

    const drafts = await service.estimatePhoto(photo, '  cooked in butter  ');

    expect(drafts[0].name).toBe('Butter, as the note says: "cooked in butter"');
  });
});
