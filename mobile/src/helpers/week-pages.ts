import { addDays, startOfWeek } from './format';

const WEEKS_BACK = 260;
const WEEK = 7 * 86_400_000;

export const WEEK_PAGES = WEEKS_BACK + 1;

export function weekPage(day: Date, today: Date): number {
  const weeksAgo = Math.round((startOfWeek(today).getTime() - startOfWeek(day).getTime()) / WEEK);
  return Math.min(WEEK_PAGES - 1, Math.max(0, WEEK_PAGES - 1 - weeksAgo));
}

export function mondayOfPage(page: number, today: Date): Date {
  return addDays(startOfWeek(today), (page - (WEEK_PAGES - 1)) * 7);
}

export function sameWeekdayOnPage(day: Date, page: number, today: Date): Date {
  const moved = addDays(day, (page - weekPage(day, today)) * 7);
  return moved.getTime() > today.getTime() ? today : moved;
}
