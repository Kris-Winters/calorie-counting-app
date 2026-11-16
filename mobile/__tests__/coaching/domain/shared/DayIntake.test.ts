import { DayIntake } from '@/coaching/domain/shared/DayIntake';

describe('DayIntake', () => {
  it('is under half of its goal below half the kcal goal', () => {
    const day = new DayIntake(new Date(2026, 10, 19), 640, 1815);

    expect(day.underHalfOfGoal()).toBe(true);
  });

  it('is not under half of its goal at exactly half', () => {
    const day = new DayIntake(new Date(2026, 10, 19), 1000, 2000);

    expect(day.underHalfOfGoal()).toBe(false);
  });

  it('is never under half of its goal without a kcal goal', () => {
    const day = new DayIntake(new Date(2026, 10, 19), 300, null);

    expect(day.underHalfOfGoal()).toBe(false);
  });
});
