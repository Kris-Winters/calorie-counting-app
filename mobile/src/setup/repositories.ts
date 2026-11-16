import { LocalGoalPeriodRepository } from '@/infrastructure/LocalGoalPeriodRepository';
import { LocalMealRepository } from '@/infrastructure/LocalMealRepository';
import { LocalProductRepository } from '@/infrastructure/LocalProductRepository';
import { LocalSavedMealRepository } from '@/infrastructure/LocalSavedMealRepository';
import { LocalSleepScheduleRepository } from '@/infrastructure/LocalSleepScheduleRepository';
import { LocalWeightEntryRepository } from '@/infrastructure/LocalWeightEntryRepository';

export const mealRepository = new LocalMealRepository();
export const goalPeriodRepository = new LocalGoalPeriodRepository();
export const savedMealRepository = new LocalSavedMealRepository();
export const sleepScheduleRepository = new LocalSleepScheduleRepository();
export const productRepository = new LocalProductRepository();
export const weightEntryRepository = new LocalWeightEntryRepository();
