import { LocalGoalPeriodRepository } from '@/infrastructure/LocalGoalPeriodRepository';
import { LocalMealRepository } from '@/infrastructure/LocalMealRepository';
import { LocalSavedMealRepository } from '@/infrastructure/LocalSavedMealRepository';

export const mealRepository = new LocalMealRepository();
export const goalPeriodRepository = new LocalGoalPeriodRepository();
export const savedMealRepository = new LocalSavedMealRepository();
