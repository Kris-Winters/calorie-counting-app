import { LocalGoalPeriodRepository } from '@/infrastructure/LocalGoalPeriodRepository';
import { LocalMealRepository } from '@/infrastructure/LocalMealRepository';
import { LocalSavedMealRepository } from '@/infrastructure/LocalSavedMealRepository';
import { LocalSleepScheduleRepository } from '@/infrastructure/LocalSleepScheduleRepository';

export const mealRepository = new LocalMealRepository();
export const goalPeriodRepository = new LocalGoalPeriodRepository();
export const savedMealRepository = new LocalSavedMealRepository();
export const sleepScheduleRepository = new LocalSleepScheduleRepository();
