import { GoalPeriod } from '@/domain/goal-period/GoalPeriod';
import { Micronutrients } from '@/domain/shared/Micronutrients';
import { Nutrition } from '@/domain/shared/Nutrition';

describe('GoalPeriod', () => {
  it('needs a target of more than 0 kcal', () => {
    const today = new Date(2026, 10, 14);
    const target = new Nutrition(0, 140, 200, 70);

    expect(() => GoalPeriod.start(today, target)).toThrow('A goal needs more than 0 kcal.');
  });

  it('has no micronutrients in its target', () => {
    const today = new Date(2026, 10, 14);
    const target = new Nutrition(2200, 140, 200, 70, new Micronutrients({ fibre: 30 }));

    expect(() => GoalPeriod.start(today, target)).toThrow('A goal has no micronutrients.');
  });

  it('does not change to a target with micronutrients', () => {
    const today = new Date(2026, 10, 14);
    const period = GoalPeriod.start(today, new Nutrition(2200, 140, 200, 70));
    const target = new Nutrition(2000, 140, 200, 70, new Micronutrients({ salt: 6 }));

    expect(() => period.changeTarget(target, today)).toThrow('A goal has no micronutrients.');
  });
});
