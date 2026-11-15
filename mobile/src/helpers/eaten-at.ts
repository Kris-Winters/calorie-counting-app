import { isSameDay } from '@/helpers/format';

function atTime(day: Date, time: Date): Date {
  return new Date(day.getFullYear(), day.getMonth(), day.getDate(), time.getHours(), time.getMinutes());
}

export function eatenAtFor(day: Date, time: Date | null, now: Date): Date {
  if (time !== null) return atTime(day, time);
  return isSameDay(day, now) ? now : atTime(day, now);
}
