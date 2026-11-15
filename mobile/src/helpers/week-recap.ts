import type { DaySummary } from '@/domain/shared/DaySummary';
import { isLogged } from '@/helpers/dashboard';
import { isSameDay } from '@/helpers/format';

export type BudgetPiece = { day: Date; share: number; filled: number; over: boolean; today: boolean };

export type BudgetResult = { kind: 'left' | 'under' | 'over'; kcal: number };

export type WeekBudget = {
  budget: number;
  eaten: number;
  result: BudgetResult;
  pieces: BudgetPiece[];
  range: string;
  goalDays: number;
  daysLeft: { count: number; names: string } | null;
};

export type StreakDot = 'logged' | 'missed' | 'future';

export type WeekHighlights = {
  streak: { days: number; dots: StreakDot[] } | null;
  closest: { day: Date; eaten: number; goal: number } | null;
  mostProtein: { day: Date; protein: number; goal: number | null } | null;
};

const WEEKDAY_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function isAfter(day: Date, today: Date): boolean {
  return day.getTime() > today.getTime();
}

function isBefore(day: Date, today: Date): boolean {
  return day.getTime() < today.getTime();
}

function isOverGoal(summary: DaySummary): boolean {
  return summary.goal !== null && summary.total.calories > summary.goal.calories;
}

function dayName(day: Date, today: Date): string {
  return isSameDay(day, today) ? 'today' : WEEKDAY_SHORT[day.getDay()];
}

function namesOf(days: readonly Date[], today: Date): string {
  const names = days.map((day) => dayName(day, today));
  if (names.length === 1) return names[0];
  if (names.length === 2) return `${names[0]} and ${names[1]}`;
  return `${names[0]} to ${names[names.length - 1]}`;
}

export function weekBudget(summaries: readonly DaySummary[], today: Date): WeekBudget | null {
  const withGoal = summaries.filter((summary) => summary.goal !== null);
  if (withGoal.length === 0) return null;

  const budget = withGoal.reduce((sum, summary) => sum + (summary.goal?.calories ?? 0), 0);
  const eaten = withGoal.reduce((sum, summary) => sum + summary.total.calories, 0);
  const ended = summaries.every((summary) => isBefore(summary.day, today));

  let result: BudgetResult;
  if (eaten > budget) result = { kind: 'over', kcal: eaten - budget };
  else result = { kind: ended ? 'under' : 'left', kcal: budget - eaten };

  const pieces = withGoal.map((summary) => {
    const goal = summary.goal?.calories ?? 0;
    return {
      day: summary.day,
      share: goal / budget,
      filled: goal > 0 ? Math.min(summary.total.calories / goal, 1) : 0,
      over: isOverGoal(summary),
      today: isSameDay(summary.day, today),
    };
  });

  const first = WEEKDAY_SHORT[withGoal[0].day.getDay()];
  const last = WEEKDAY_SHORT[withGoal[withGoal.length - 1].day.getDay()];
  const remaining = withGoal.filter((summary) => !isBefore(summary.day, today)).map((summary) => summary.day);

  return {
    budget,
    eaten,
    result,
    pieces,
    range: withGoal.length === 1 ? first : `${first} – ${last}`,
    goalDays: withGoal.length,
    daysLeft: ended || remaining.length === 0 ? null : { count: remaining.length, names: namesOf(remaining, today) },
  };
}

function longestRun(summaries: readonly DaySummary[], today: Date): number {
  let longest = 0;
  let run = 0;
  for (const summary of summaries) {
    run = !isAfter(summary.day, today) && isLogged(summary) ? run + 1 : 0;
    longest = Math.max(longest, run);
  }
  return longest;
}

function firstWithMost<T>(items: readonly T[], value: (item: T) => number): T | null {
  return items.reduce<T | null>((best, item) => (best === null || value(item) > value(best) ? item : best), null);
}

export function weekHighlights(summaries: readonly DaySummary[], today: Date): WeekHighlights {
  const run = longestRun(summaries, today);
  const dots: StreakDot[] = summaries.map((summary) => {
    if (isLogged(summary) && !isAfter(summary.day, today)) return 'logged';
    return isBefore(summary.day, today) ? 'missed' : 'future';
  });

  const finished = summaries.filter(
    (summary) => isBefore(summary.day, today) && isLogged(summary) && !isOverGoal(summary),
  );
  const closest = firstWithMost(
    finished.filter((summary) => summary.goal !== null),
    (summary) => summary.total.calories - (summary.goal?.calories ?? 0),
  );
  const mostProtein = firstWithMost(
    finished.filter((summary) => summary.total.protein > 0),
    (summary) => summary.total.protein,
  );

  return {
    streak: run >= 2 ? { days: run, dots } : null,
    closest:
      closest === null || closest.goal === null
        ? null
        : { day: closest.day, eaten: closest.total.calories, goal: closest.goal.calories },
    mostProtein:
      mostProtein === null
        ? null
        : { day: mostProtein.day, protein: mostProtein.total.protein, goal: mostProtein.goal?.protein ?? null },
  };
}
