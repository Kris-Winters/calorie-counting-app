import { WeightService } from '@/application/WeightService';
import { weightEntryRepository } from '@/setup/repositories';

export const weightService = new WeightService(weightEntryRepository);
