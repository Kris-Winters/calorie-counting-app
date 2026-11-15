import { fromDayKey, isSameDay, toDayKey } from '@/helpers/format';

function atTime(day: Date, time: Date): Date {
  return new Date(day.getFullYear(), day.getMonth(), day.getDate(), time.getHours(), time.getMinutes());
}

export function eatenAtFor(day: Date, time: Date | null, now: Date): Date {
  if (time !== null) return atTime(day, time);
  return isSameDay(day, now) ? now : atTime(day, now);
}

export type LogParams = { day: string; time?: string };

export function logParams(day: Date, time: Date | null): LogParams {
  return time !== null ? { day: toDayKey(day), time: String(time.getTime()) } : { day: toDayKey(day) };
}

export function logDayFrom(key: string | undefined, today: Date): Date {
  const day = key ? fromDayKey(key) : null;
  return day !== null && day.getTime() <= today.getTime() ? day : today;
}

export function logTimeFrom(param: string | undefined): Date | null {
  const time = param ? new Date(Number(param)) : null;
  return time !== null && !Number.isNaN(time.getTime()) ? time : null;
}
