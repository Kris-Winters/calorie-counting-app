import { SavedMealService } from '@/application/SavedMealService';
import { Meal } from '@/domain/meal/Meal';
import type { MealId } from '@/domain/meal/MealId';
import type { MealRepository } from '@/domain/meal/MealRepository';
import type { SavedMeal } from '@/domain/saved-meal/SavedMeal';
import type { SavedMealId } from '@/domain/saved-meal/SavedMealId';
import type { SavedMealRepository } from '@/domain/saved-meal/SavedMealRepository';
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

class InMemorySavedMealRepository implements SavedMealRepository {
  private readonly savedMeals = new Map<string, SavedMeal>();

  async save(savedMeal: SavedMeal): Promise<void> {
    this.savedMeals.set(savedMeal.id.value, savedMeal);
  }

  async findById(id: SavedMealId): Promise<SavedMeal | null> {
    return this.savedMeals.get(id.value) ?? null;
  }

  async findAll(): Promise<readonly SavedMeal[]> {
    return [...this.savedMeals.values()];
  }

  async delete(id: SavedMealId): Promise<void> {
    this.savedMeals.delete(id.value);
  }
}

describe('SavedMealService', () => {
  it('keeps a logged meal as a saved meal with the same items', async () => {
    const meals = new InMemoryMealRepository();
    const service = new SavedMealService(new InMemorySavedMealRepository(), meals);
    const meal = Meal.log(new Date(2026, 10, 14, 12, 30), [
      new ItemDraft('Chicken wrap large', new Nutrition(530, 34, 55, 19)),
    ]);
    await meals.save(meal);

    await service.saveMeal(meal.id, 'Wrap lunch');

    const [savedMeal] = await service.savedMeals();
    expect(savedMeal.name).toBe('Wrap lunch');
    expect(savedMeal.items).toEqual([
      new ItemDraft('Chicken wrap large', new Nutrition(530, 34, 55, 19)),
    ]);
  });

  it('keeps the portion of each item of a logged meal', async () => {
    const meals = new InMemoryMealRepository();
    const service = new SavedMealService(new InMemorySavedMealRepository(), meals);
    const meal = Meal.log(new Date(2026, 10, 14, 19, 0), [
      new ItemDraft(
        'Spaghetti bolognese (large plate, about 450 g)',
        new Nutrition(515, 25, 66, 17),
        0.5,
      ),
    ]);
    await meals.save(meal);

    const savedMeal = await service.saveMeal(meal.id, 'Half a plate of spaghetti');

    expect(savedMeal.items).toEqual([
      new ItemDraft(
        'Spaghetti bolognese (large plate, about 450 g)',
        new Nutrition(515, 25, 66, 17),
        0.5,
      ),
    ]);
  });

  it('keeps a saved meal made from scratch with its name and items', async () => {
    const service = new SavedMealService(new InMemorySavedMealRepository(), new InMemoryMealRepository());

    await service.createSavedMeal('Greek yogurt bowl', [
      new ItemDraft('Greek yogurt 2% (200 g)', new Nutrition(146, 20, 8, 4)),
      new ItemDraft('Granola with nuts (40 g)', new Nutrition(184, 4, 25, 7)),
    ]);

    const [savedMeal] = await service.savedMeals();
    expect(savedMeal.name).toBe('Greek yogurt bowl');
    expect(savedMeal.items).toEqual([
      new ItemDraft('Greek yogurt 2% (200 g)', new Nutrition(146, 20, 8, 4)),
      new ItemDraft('Granola with nuts (40 g)', new Nutrition(184, 4, 25, 7)),
    ]);
  });

  it('does not make a saved meal from scratch without a name', async () => {
    const service = new SavedMealService(new InMemorySavedMealRepository(), new InMemoryMealRepository());

    await expect(
      service.createSavedMeal('   ', [new ItemDraft('Banana', new Nutrition(105, 1, 27, 0))]),
    ).rejects.toThrow('A saved meal needs a name.');
  });

  it('does not make a saved meal from scratch without items', async () => {
    const service = new SavedMealService(new InMemorySavedMealRepository(), new InMemoryMealRepository());

    await expect(service.createSavedMeal('Greek yogurt bowl', [])).rejects.toThrow(
      'A saved meal needs at least one item. To remove everything, delete the saved meal.',
    );
  });

  it('keeps the micronutrients of each item of a logged meal', async () => {
    const meals = new InMemoryMealRepository();
    const service = new SavedMealService(new InMemorySavedMealRepository(), meals);
    const meal = Meal.log(new Date(2026, 10, 14, 12, 45), [
      new ItemDraft(
        'Apple (1 medium)',
        new Nutrition(95, 0.5, 25, 0.3, new Micronutrients({ fibre: 4.4, caffeine: 0 })),
      ),
    ]);
    await meals.save(meal);

    const savedMeal = await service.saveMeal(meal.id, 'Apple');

    expect(savedMeal.items[0].nutrition.micros).toEqual(new Micronutrients({ fibre: 4.4, caffeine: 0 }));
  });
});
