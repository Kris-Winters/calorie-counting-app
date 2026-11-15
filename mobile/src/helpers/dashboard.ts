import type { DaySummary } from '@/domain/shared/DaySummary';
import type { Nutrition } from '@/domain/shared/Nutrition';
import { gramsAgainstGoal, isSameDay } from '@/helpers/format';

export type Metric = 'kcal' | 'protein' | 'carbs' | 'fat';

export type ChartBar =
  | { kind: 'none' }
  | { kind: 'bar'; value: number; height: number; goalAt: number | null; hatch: number; top: number };

export type GoalRing = 'none' | 'noGoal' | 'within' | 'over';

export type DaysWithinGoal = { within: number; counted: number; emptyLine: string | null };

const WEEKDAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const COUNT_WORDS = ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven'];
const MIN_OVER = 3;
const MIN_BAR = 3;
const VALUE_ABOVE_GOAL = 2;

function tenths(value: number): number {
  return Math.round(value * 10) / 10;
}

function isAfter(day: Date, today: Date): boolean {
  return day.getTime() > today.getTime();
}

export function isLogged(summary: DaySummary): boolean {
  const { calories, protein, carbs, fat } = summary.total;
  return calories > 0 || protein > 0 || carbs > 0 || fat > 0;
}

export function amountOf(nutrition: Nutrition, metric: Metric): number {
  return metric === 'kcal' ? nutrition.calories : nutrition[metric];
}

function isOver(value: number, goal: number, metric: Metric): boolean {
  return metric === 'kcal' ? value > goal : gramsAgainstGoal(value, goal).over;
}

function soFar(summaries: readonly DaySummary[], today: Date): DaySummary[] {
  return summaries.filter((summary) => !isAfter(summary.day, today));
}

export function burgerLine(summaries: readonly DaySummary[], today: Date): string {
  const logged = soFar(summaries, today).filter(isLogged).length;
  if (logged === 0) return "New week, let's go!";
  return `${COUNT_WORDS[logged]} ${logged === 1 ? 'day' : 'days'} logged!`;
}

export function dayHeading(day: Date, today: Date): { name: string; date: string } {
  const year = day.getFullYear() === today.getFullYear() ? '' : ` ${day.getFullYear()}`;
  const date = `${day.getDate()} ${MONTHS[day.getMonth()]}${year}`;
  if (isSameDay(day, today)) return { name: 'Today', date: `${WEEKDAY_NAMES[day.getDay()]} ${date}` };
  return { name: WEEKDAY_NAMES[day.getDay()], date };
}

export function chartBars(
  summaries: readonly DaySummary[],
  today: Date,
  metric: Metric,
  maxHeight: number,
): ChartBar[] {
  const logged = soFar(summaries, today).filter(isLogged);
  const highest = Math.max(
    0,
    ...logged.map((summary) =>
      Math.max(amountOf(summary.total, metric), summary.goal === null ? 0 : amountOf(summary.goal, metric)),
    ),
  );
  const scale = highest > 0 ? maxHeight / highest : 0;

  return summaries.map((summary) => {
    if (isAfter(summary.day, today) || !isLogged(summary)) return { kind: 'none' };
    const value = amountOf(summary.total, metric);
    let height = value > 0 ? Math.max(MIN_BAR, tenths(value * scale)) : 0;
    if (summary.goal === null) return { kind: 'bar', value, height, goalAt: null, hatch: 0, top: height };
    const goal = amountOf(summary.goal, metric);
    const goalAt = tenths(goal * scale);
    let hatch = 0;
    if (isOver(value, goal, metric)) {
      height = Math.max(height, tenths(goalAt + MIN_OVER));
      hatch = tenths(height - goalAt);
    }
    return { kind: 'bar', value, height, goalAt, hatch, top: Math.max(height, tenths(goalAt + VALUE_ABOVE_GOAL)) };
  });
}

export function showsNoGoalNote(summaries: readonly DaySummary[], today: Date, summary: DaySummary): boolean {
  return (
    summaries.some((other) => other.goal !== null) &&
    summary.goal === null &&
    isLogged(summary) &&
    !isAfter(summary.day, today)
  );
}

export function goalRing(summary: DaySummary, today: Date): GoalRing {
  if (isAfter(summary.day, today) || !isLogged(summary)) return 'none';
  if (summary.goal === null) return 'noGoal';
  return summary.total.calories > summary.goal.calories ? 'over' : 'within';
}

export function daysWithinGoal(summaries: readonly DaySummary[], today: Date): DaysWithinGoal {
  const rings = soFar(summaries, today).map((summary) => goalRing(summary, today));
  const within = rings.filter((ring) => ring === 'within').length;
  const counted = within + rings.filter((ring) => ring === 'over').length;
  if (counted > 0) return { within, counted, emptyLine: null };
  const anyGoal = soFar(summaries, today).some((summary) => summary.goal !== null);
  return { within, counted, emptyLine: anyGoal ? 'No days yet' : 'No goal yet' };
}
