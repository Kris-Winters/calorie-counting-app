import { MealService } from '@/application/MealService';
import { AiNutritionEstimator } from '@/infrastructure/AiNutritionEstimator';
import { goalPeriodRepository, mealRepository } from '@/setup/repositories';

export const mealService = new MealService(
  mealRepository,
  new AiNutritionEstimator(process.env.EXPO_PUBLIC_ANTHROPIC_API_KEY),
  goalPeriodRepository,
);
