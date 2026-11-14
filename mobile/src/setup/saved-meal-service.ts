import { SavedMealService } from '@/application/SavedMealService';
import { mealRepository, savedMealRepository } from '@/setup/repositories';

export const savedMealService = new SavedMealService(savedMealRepository, mealRepository);
