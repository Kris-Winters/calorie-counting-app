import { GoalPeriod } from '@/domain/goal-period/GoalPeriod';
import { Nutrition } from '@/domain/shared/Nutrition';

describe('GoalPeriod', () => {
  it('needs a target of more than 0 kcal', () => {
    const today = new Date(2026, 10, 14);
    const target = new Nutrition(0, 140, 200, 70);

    expect(() => GoalPeriod.start(today, target)).toThrow('A goal needs more than 0 kcal.');
  });
});
