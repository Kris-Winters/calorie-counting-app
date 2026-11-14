import { GoalPeriod } from '@/domain/goal-period/GoalPeriod';
import type { GoalPeriodRepository } from '@/domain/goal-period/GoalPeriodRepository';
import type { Nutrition } from '@/domain/shared/Nutrition';

export class GoalService {
  private readonly repository: GoalPeriodRepository;

  constructor(repository: GoalPeriodRepository) {
    this.repository = repository;
  }

  async setGoal(target: Nutrition): Promise<void> {
    const today = new Date();
    const period = await this.repository.findByDay(today);
    if (period !== null && this.startsOn(period, today)) {
      period.changeTarget(target, today);
      await this.repository.save(period);
    } else {
      await this.repository.save(GoalPeriod.start(today, target));
    }
  }

  async removeGoal(): Promise<void> {
    const today = new Date();
    const period = await this.repository.findByDay(today);
    if (period === null || period.target === null) {
      return;
    }
    if (this.startsOn(period, today)) {
      period.removeTarget(today);
      await this.repository.save(period);
    } else {
      await this.repository.save(GoalPeriod.start(today, null));
    }
  }

  async goalOfDay(day: Date): Promise<Nutrition | null> {
    const period = await this.repository.findByDay(day);
    return period?.target ?? null;
  }

  private startsOn(period: GoalPeriod, day: Date): boolean {
    const start = period.startsOn;
    return (
      start.getFullYear() === day.getFullYear() &&
      start.getMonth() === day.getMonth() &&
      start.getDate() === day.getDate()
    );
  }
}
