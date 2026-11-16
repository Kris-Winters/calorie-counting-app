import type { DayIntake } from './DayIntake';
import type { GoalProposal } from './GoalProposal';
import type { WeightPoint } from './WeightPoint';

// What Coaching asks of Meal logging, in Coaching's own words.
export interface Diary {
  daysBetween(from: Date, to: Date): Promise<readonly DayIntake[]>;
  weighInsBetween(from: Date, to: Date): Promise<readonly WeightPoint[]>;
  trendOn(day: Date): Promise<number | null>;
  logWeight(weight: number): Promise<void>;
  setGoal(proposal: GoalProposal): Promise<void>;
}
