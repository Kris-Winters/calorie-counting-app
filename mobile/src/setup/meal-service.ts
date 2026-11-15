import { MealService } from '@/application/MealService';
import { nutritionEstimator } from '@/setup/nutrition-estimator';
import { goalPeriodRepository, mealRepository } from '@/setup/repositories';

export const mealService = new MealService(mealRepository, nutritionEstimator, goalPeriodRepository);
