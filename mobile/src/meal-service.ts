import { MealService } from '@/application/MealService';
import { AiNutritionEstimator } from '@/infrastructure/AiNutritionEstimator';
import { LocalMealRepository } from '@/infrastructure/LocalMealRepository';

export const mealService = new MealService(
  new LocalMealRepository(),
  new AiNutritionEstimator(process.env.EXPO_PUBLIC_ANTHROPIC_API_KEY),
);
