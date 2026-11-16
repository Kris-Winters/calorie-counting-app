import { CoachService } from '@/coaching/application/CoachService';
import { LocalCoachProfileRepository } from '@/coaching/infrastructure/LocalCoachProfileRepository';
import { LocalWeekCheckRepository } from '@/coaching/infrastructure/LocalWeekCheckRepository';
import { MealLoggingDiary } from '@/coaching/infrastructure/MealLoggingDiary';
import { goalService } from '@/setup/goal-service';
import { mealService } from '@/setup/meal-service';
import { weightService } from '@/setup/weight-service';

export const coachService = new CoachService(
  new LocalCoachProfileRepository(),
  new LocalWeekCheckRepository(),
  new MealLoggingDiary(mealService, weightService, goalService),
);
