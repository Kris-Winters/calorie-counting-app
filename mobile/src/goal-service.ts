import { GoalService } from '@/application/GoalService';
import { goalPeriodRepository } from '@/repositories';

export const goalService = new GoalService(goalPeriodRepository);
