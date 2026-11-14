import { ItemDraft } from '@/domain/shared/ItemDraft';
import type { MealId } from '@/domain/meal/MealId';
import type { MealRepository } from '@/domain/meal/MealRepository';
import { SavedMeal } from '@/domain/saved-meal/SavedMeal';
import type { SavedMealId } from '@/domain/saved-meal/SavedMealId';
import type { SavedMealRepository } from '@/domain/saved-meal/SavedMealRepository';

export class SavedMealService {
  private readonly repository: SavedMealRepository;
  private readonly mealRepository: MealRepository;

  constructor(repository: SavedMealRepository, mealRepository: MealRepository) {
    this.repository = repository;
    this.mealRepository = mealRepository;
  }

  async saveMeal(mealId: MealId, name: string): Promise<SavedMeal> {
    const meal = await this.mealRepository.findById(mealId);
    if (meal === null) {
      throw new Error('This meal does not exist anymore.');
    }
    const items = meal.items.map((item) => new ItemDraft(item.name, item.nutrition, item.portion));
    const savedMeal = SavedMeal.create(name, items);
    await this.repository.save(savedMeal);
    return savedMeal;
  }

  async createSavedMeal(name: string, items: readonly ItemDraft[]): Promise<SavedMeal> {
    const savedMeal = SavedMeal.create(name, items);
    await this.repository.save(savedMeal);
    return savedMeal;
  }

  async rename(savedMealId: SavedMealId, name: string): Promise<void> {
    const savedMeal = await this.load(savedMealId);
    savedMeal.rename(name);
    await this.repository.save(savedMeal);
  }

  async changeItems(savedMealId: SavedMealId, items: readonly ItemDraft[]): Promise<void> {
    const savedMeal = await this.load(savedMealId);
    savedMeal.changeItems(items);
    await this.repository.save(savedMeal);
  }

  async deleteSavedMeal(savedMealId: SavedMealId): Promise<void> {
    await this.repository.delete(savedMealId);
  }

  async findSavedMeal(savedMealId: SavedMealId): Promise<SavedMeal | null> {
    return this.repository.findById(savedMealId);
  }

  async savedMeals(): Promise<readonly SavedMeal[]> {
    return this.repository.findAll();
  }

  private async load(savedMealId: SavedMealId): Promise<SavedMeal> {
    const savedMeal = await this.repository.findById(savedMealId);
    if (savedMeal === null) {
      throw new Error('This saved meal does not exist anymore.');
    }
    return savedMeal;
  }
}
