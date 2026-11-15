import type { CaffeineCurve } from '@/domain/meal/CaffeineCurve';
import type { Meal } from '@/domain/meal/Meal';
import { addDays, formatTime, formatWholeGrams, startOfDay } from '@/helpers/format';

const LINE_STEP = 10 * 60_000;
const HOUR_LABEL_EVERY = 3;
const AFTER_LATE_BEDTIME = 60;
const SCALE_STEPS = [25, 50, 100, 150, 200, 250, 500, 1000];

// A bedtime before this time of day belongs to the night that follows the day, not to its early morning.
export const NIGHT_ENDS = 6 * 60;

export const DEFAULT_BEDTIME = 23 * 60;

export type CaffeineWindow = { from: Date; to: Date };
export type CaffeinePoint = { at: number; level: number };
export type CaffeineScale = { max: number; ticks: number[] };
export type CaffeineRow = { key: string; at: Date; name: string; portion: number; amount: number };
export type ChartBox = { left: number; right: number; top: number; bottom: number };

export type CaffeineChart = {
  ticks: { y: number; label: string }[];
  hours: { x: number; label: string; current: boolean }[];
  past: string;
  pastArea: string;
  future: string;
  futureArea: string;
  now: { x: number; y: number };
  bedtime: { x: number; y: number } | null;
  empty: boolean;
};

export function atTimeOfDay(day: Date, minutes: number): Date {
  return new Date(day.getFullYear(), day.getMonth(), day.getDate(), 0, minutes);
}

export function minutesOfDay(date: Date): number {
  return date.getHours() * 60 + date.getMinutes();
}

export function formatBedtime(minutes: number): string {
  return formatTime(atTimeOfDay(new Date(2026, 0, 1), minutes));
}

export function formatMg(mg: number): string {
  return formatWholeGrams(mg);
}

export function caffeineWindow(day: Date, bedtime: number | null): CaffeineWindow {
  const from = startOfDay(day);
  if (bedtime === null || bedtime >= NIGHT_ENDS) {
    return { from, to: addDays(from, 1) };
  }
  return { from, to: atTimeOfDay(addDays(from, 1), bedtime + AFTER_LATE_BEDTIME) };
}

export function bedtimeMoment(day: Date, bedtime: number | null, now: Date): Date | null {
  if (bedtime === null) return null;
  const onTheDay = atTimeOfDay(day, bedtime);
  if (bedtime >= NIGHT_ENDS || now.getTime() <= onTheDay.getTime()) return onTheDay;
  return atTimeOfDay(addDays(day, 1), bedtime);
}

export function caffeineLine(curve: CaffeineCurve, from: Date, to: Date): CaffeinePoint[] {
  const start = from.getTime();
  const end = to.getTime();
  const points: CaffeinePoint[] = [];
  for (let at = start; at < end; at += LINE_STEP) {
    points.push({ at, level: curve.levelAt(new Date(at)) });
  }
  points.push({ at: end, level: curve.levelAt(to) });
  for (const dose of curve.doses) {
    const at = dose.takenAt.getTime();
    if (at > start && at <= end) {
      points.push({ at, level: curve.levelAt(new Date(at - 1)) });
      points.push({ at, level: curve.levelAt(dose.takenAt) });
    }
  }
  return points.sort((a, b) => a.at - b.at || a.level - b.level);
}

export function caffeineScale(curve: CaffeineCurve, from: Date, to: Date): CaffeineScale {
  const start = from.getTime();
  const end = to.getTime();
  const peaks = curve.doses
    .filter((dose) => dose.takenAt.getTime() > start && dose.takenAt.getTime() <= end)
    .map((dose) => curve.levelAt(dose.takenAt));
  const peak = Math.max(curve.levelAt(from), ...peaks);
  const step =
    SCALE_STEPS.find((candidate) => candidate * 4 >= peak) ?? Math.ceil(peak / 4 / 1000) * 1000;
  return { max: step * 4, ticks: [step, step * 2, step * 3, step * 4] };
}

export function carriedOver(curve: CaffeineCurve, from: Date): number {
  return curve.levelAt(new Date(from.getTime() - 1));
}

export function caffeineRows(meals: readonly Meal[]): CaffeineRow[] {
  const rows: CaffeineRow[] = [];
  const inOrder = [...meals].sort((a, b) => a.eatenAt.getTime() - b.eatenAt.getTime());
  for (const meal of inOrder) {
    for (const item of meal.items) {
      const amount = item.total().micros.caffeine;
      if (amount !== null && amount > 0) {
        rows.push({ key: item.id.value, at: meal.eatenAt, name: item.name, portion: item.portion, amount });
      }
    }
  }
  return rows;
}

export function caffeineChart(
  curve: CaffeineCurve,
  day: Date,
  bedtime: number | null,
  now: Date,
  box: ChartBox,
): CaffeineChart {
  const { from, to } = caffeineWindow(day, bedtime);
  const start = from.getTime();
  const end = to.getTime();
  const current = new Date(Math.min(Math.max(now.getTime(), start), end));
  const scale = caffeineScale(curve, from, to);
  const x = (at: number) => box.left + ((at - start) / (end - start)) * (box.right - box.left);
  const y = (level: number) => box.bottom - (level / scale.max) * (box.bottom - box.top);
  const place = (point: CaffeinePoint) => `${x(point.at).toFixed(1)} ${y(point.level).toFixed(1)}`;
  const line = (points: readonly CaffeinePoint[]) =>
    points.map((point, index) => `${index === 0 ? 'M' : 'L'}${place(point)}`).join(' ');
  const area = (points: readonly CaffeinePoint[]) => {
    const first = x(points[0].at).toFixed(1);
    const last = x(points[points.length - 1].at).toFixed(1);
    return `${line(points)} L${last} ${box.bottom} L${first} ${box.bottom} Z`;
  };

  const past = caffeineLine(curve, from, current);
  const future = caffeineLine(curve, current, to);
  const hours: CaffeineChart['hours'] = [];
  for (let hour = 0; atTimeOfDay(from, hour * 60).getTime() <= end; hour += HOUR_LABEL_EVERY) {
    const at = atTimeOfDay(from, hour * 60).getTime();
    const half = (HOUR_LABEL_EVERY * 60) / 2;
    const nearFrom = atTimeOfDay(from, hour * 60 - half).getTime();
    const nearTo = atTimeOfDay(from, hour * 60 + half).getTime();
    hours.push({
      x: x(at),
      label: String(hour % 24).padStart(2, '0'),
      current: nearFrom <= current.getTime() && current.getTime() < nearTo,
    });
  }
  const bedtimeAt = bedtimeMoment(day, bedtime, now);

  return {
    ticks: scale.ticks.map((tick) => ({ y: y(tick), label: formatMg(tick) })),
    hours,
    past: line(past),
    pastArea: area(past),
    future: line(future),
    futureArea: area(future),
    now: { x: x(current.getTime()), y: y(curve.levelAt(current)) },
    bedtime: bedtimeAt === null ? null : { x: x(bedtimeAt.getTime()), y: y(curve.levelAt(bedtimeAt)) },
    empty: past.concat(future).every((point) => point.level === 0),
  };
}
