import type { GoalService } from '@/application/GoalService';
import type { MealService } from '@/application/MealService';
import type { WeightService } from '@/application/WeightService';
import { DayIntake } from '@/coaching/domain/shared/DayIntake';
import type { Diary } from '@/coaching/domain/shared/Diary';
import type { GoalProposal } from '@/coaching/domain/shared/GoalProposal';
import { WeightPoint } from '@/coaching/domain/shared/WeightPoint';
import { Nutrition } from '@/domain/shared/Nutrition';

// The one class in Coaching that knows Meal logging: it translates between the two contexts.
export class MealLoggingDiary implements Diary {
  private readonly mealService: MealService;
  private readonly weightService: WeightService;
  private readonly goalService: GoalService;

  constructor(mealService: MealService, weightService: WeightService, goalService: GoalService) {
    this.mealService = mealService;
    this.weightService = weightService;
    this.goalService = goalService;
  }

  async daysBetween(from: Date, to: Date): Promise<readonly DayIntake[]> {
    const summaries = await this.mealService.daysOverview(from, to);
    return summaries
      .filter(({ total }) => total.calories > 0 || total.protein > 0 || total.carbs > 0 || total.fat > 0)
      .map((summary) => new DayIntake(summary.day, summary.total.calories, summary.goal?.calories ?? null));
  }

  async weighInsBetween(from: Date, to: Date): Promise<readonly WeightPoint[]> {
    const trend = await this.weightService.weightTrend();
    const first = dayOf(from).getTime();
    const last = dayOf(to).getTime();
    return trend.entries
      .filter((entry) => entry.day.getTime() >= first && entry.day.getTime() <= last)
      .map((entry) => new WeightPoint(entry.day, trend.trendOn(entry.day) ?? entry.weight));
  }

  async trendOn(day: Date): Promise<number | null> {
    return (await this.weightService.weightTrend()).trendOn(day);
  }

  async logWeight(weight: number): Promise<void> {
    await this.weightService.logWeight(weight);
  }

  async setGoal(proposal: GoalProposal): Promise<void> {
    await this.goalService.setGoal(new Nutrition(proposal.calories, proposal.protein, proposal.carbs, proposal.fat));
  }
}

function dayOf(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}
