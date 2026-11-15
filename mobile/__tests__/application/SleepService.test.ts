import { SleepService } from '@/application/SleepService';
import { SleepSchedule } from '@/domain/sleep-schedule/SleepSchedule';
import type { SleepScheduleRepository } from '@/domain/sleep-schedule/SleepScheduleRepository';

class InMemorySleepScheduleRepository implements SleepScheduleRepository {
  private bedtime: number | null = null;

  async save(schedule: SleepSchedule): Promise<void> {
    this.bedtime = schedule.bedtime;
  }

  async find(): Promise<SleepSchedule> {
    return SleepSchedule.restore(this.bedtime);
  }
}

describe('SleepService', () => {
  it('has no bedtime before one is set', async () => {
    const service = new SleepService(new InMemorySleepScheduleRepository());

    const bedtime = await service.bedtime();

    expect(bedtime).toBeNull();
  });

  it('keeps the bedtime that was set', async () => {
    const service = new SleepService(new InMemorySleepScheduleRepository());

    await service.setBedtime(1380);

    expect(await service.bedtime()).toBe(1380);
  });

  it('keeps only the last bedtime', async () => {
    const service = new SleepService(new InMemorySleepScheduleRepository());
    await service.setBedtime(1380);

    await service.setBedtime(60);

    expect(await service.bedtime()).toBe(60);
  });

  it('has no bedtime after it is removed', async () => {
    const service = new SleepService(new InMemorySleepScheduleRepository());
    await service.setBedtime(1380);

    await service.removeBedtime();

    expect(await service.bedtime()).toBeNull();
  });

  it('does not keep a bedtime that is not a time of day', async () => {
    const service = new SleepService(new InMemorySleepScheduleRepository());

    await expect(service.setBedtime(1440)).rejects.toThrow('A bedtime is a time of day, from 00:00 to 23:59.');
  });
});
