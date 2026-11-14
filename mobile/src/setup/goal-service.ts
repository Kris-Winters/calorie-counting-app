import { GoalService } from '@/application/GoalService';
import { goalPeriodRepository } from '@/setup/repositories';

export const goalService = new GoalService(goalPeriodRepository);
