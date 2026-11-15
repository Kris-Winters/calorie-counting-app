import { GoalService } from '@/application/GoalService';
import type { GoalPeriod } from '@/domain/goal-period/GoalPeriod';
import type { GoalPeriodRepository } from '@/domain/goal-period/GoalPeriodRepository';
import { Nutrition } from '@/domain/shared/Nutrition';

// Remembers one period, which is all this test needs.
class InMemoryGoalPeriodRepository implements GoalPeriodRepository {
  private period: GoalPeriod | null = null;

  async save(period: GoalPeriod): Promise<void> {
    this.period = period;
  }

  async findByDay(): Promise<GoalPeriod | null> {
    return this.period;
  }

  async findAll(): Promise<readonly GoalPeriod[]> {
    return this.period === null ? [] : [this.period];
  }
}

describe('GoalService', () => {
  it('makes a new goal the goal of today', async () => {
    const service = new GoalService(new InMemoryGoalPeriodRepository());

    await service.setGoal(new Nutrition(2200, 140, 200, 70));

    const goal = await service.goalOfDay(new Date());
    expect(goal).toEqual(new Nutrition(2200, 140, 200, 70));
  });
});
