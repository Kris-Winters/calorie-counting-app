import type { GoalPeriod } from './GoalPeriod';

export interface GoalPeriodRepository {
  save(period: GoalPeriod): Promise<void>;
  findByDay(day: Date): Promise<GoalPeriod | null>;
  findAll(): Promise<readonly GoalPeriod[]>;
}
