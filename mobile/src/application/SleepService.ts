import type { SleepScheduleRepository } from '@/domain/sleep-schedule/SleepScheduleRepository';

export class SleepService {
  private readonly repository: SleepScheduleRepository;

  constructor(repository: SleepScheduleRepository) {
    this.repository = repository;
  }

  async setBedtime(bedtime: number): Promise<void> {
    const schedule = await this.repository.find();
    schedule.changeBedtime(bedtime);
    await this.repository.save(schedule);
  }

  async removeBedtime(): Promise<void> {
    const schedule = await this.repository.find();
    schedule.removeBedtime();
    await this.repository.save(schedule);
  }

  async bedtime(): Promise<number | null> {
    const schedule = await this.repository.find();
    return schedule.bedtime;
  }
}
