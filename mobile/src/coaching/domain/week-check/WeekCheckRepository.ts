import type { WeekCheck } from './WeekCheck';

export interface WeekCheckRepository {
  save(check: WeekCheck): Promise<void>;
  findByWeek(week: Date): Promise<WeekCheck | null>;
  findByWeeks(from: Date, to: Date): Promise<readonly WeekCheck[]>;
  findLastMeasuredBefore(week: Date): Promise<WeekCheck | null>;
}
