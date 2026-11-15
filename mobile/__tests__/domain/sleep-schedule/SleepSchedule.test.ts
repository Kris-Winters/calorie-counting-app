import { SleepSchedule } from '@/domain/sleep-schedule/SleepSchedule';

describe('SleepSchedule', () => {
  it('starts without a bedtime', () => {
    const schedule = SleepSchedule.withoutBedtime();

    expect(schedule.bedtime).toBeNull();
  });

  it('takes a bedtime as the minutes after midnight', () => {
    const schedule = SleepSchedule.withoutBedtime();

    schedule.changeBedtime(1380);

    expect(schedule.bedtime).toBe(1380);
  });

  it('has no bedtime after it is removed', () => {
    const schedule = SleepSchedule.restore(1380);

    schedule.removeBedtime();

    expect(schedule.bedtime).toBeNull();
  });

  it('does not take a bedtime past 23:59', () => {
    const schedule = SleepSchedule.withoutBedtime();

    expect(() => schedule.changeBedtime(1440)).toThrow('A bedtime is a time of day, from 00:00 to 23:59.');
  });

  it('does not take a bedtime before 00:00', () => {
    const schedule = SleepSchedule.withoutBedtime();

    expect(() => schedule.changeBedtime(-1)).toThrow('A bedtime is a time of day, from 00:00 to 23:59.');
  });

  it('does not take a bedtime with part of a minute', () => {
    const schedule = SleepSchedule.withoutBedtime();

    expect(() => schedule.changeBedtime(1380.5)).toThrow('A bedtime is a time of day, from 00:00 to 23:59.');
  });

  it('comes back without a bedtime when the stored one is not a time of day', () => {
    const schedule = SleepSchedule.restore(1500);

    expect(schedule.bedtime).toBeNull();
  });
});
