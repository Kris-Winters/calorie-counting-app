import { SavedMealService } from '@/application/SavedMealService';
import { mealRepository, savedMealRepository } from '@/repositories';

export const savedMealService = new SavedMealService(savedMealRepository, mealRepository);
