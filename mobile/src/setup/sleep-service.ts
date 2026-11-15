import { SleepService } from '@/application/SleepService';
import { sleepScheduleRepository } from '@/setup/repositories';

export const sleepService = new SleepService(sleepScheduleRepository);
