import type { SleepSchedule } from './SleepSchedule';

export interface SleepScheduleRepository {
  save(schedule: SleepSchedule): Promise<void>;
  find(): Promise<SleepSchedule>;
}
