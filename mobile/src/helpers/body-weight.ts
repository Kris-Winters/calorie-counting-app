import type { WeightEntry } from '@/domain/weight-entry/WeightEntry';
import type { WeightTrend } from '@/domain/weight-entry/WeightTrend';
import { shortDay } from '@/helpers/calories-trend';
import { addDays, isSameDay, startOfDay } from '@/helpers/format';

export type WeightRange = '1M' | '3M' | '6M';

export const WEIGHT_RANGES: readonly WeightRange[] = ['1M', '3M', '6M'];

export const WEIGHT_RANGE_NAMES: Record<WeightRange, string> = {
  '1M': '1 month',
  '3M': '3 months',
  '6M': '6 months',
};

const RANGE_DAYS: Record<WeightRange, number> = { '1M': 30, '3M': 91, '6M': 182 };
const RANGE_TITLES: Record<WeightRange, string> = {
  '1M': 'Last 30 days',
  '3M': 'Last 3 months',
  '6M': 'Last 6 months',
};

const MAX_WHOLE_DIGITS = 3;
const STEPS = [0.5, 1, 2, 5, 10, 20, 50, 100];
const MIN_INTERVALS = 2;
const MAX_INTERVALS = 4;
const FIT_PADDING = 0.1;
const FIT_MIN_PADDING = 0.1;
const LABEL_EDGE = 16;
const MONTH_EDGE = 10;
const TODAY_GAP = 30;
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export type WeightDay = { day: Date; weight: number | null; trend: number | null; isToday: boolean };

export type Point = { x: number; y: number };

export type ChartBox = { left: number; right: number; top: number; bottom: number };

export type WeightSparkline = { line: string; area: string | null; end: Point };

export type WeightChart = {
  weightLine: string | null;
  weightEnd: Point | null;
  trendLine: string | null;
  trendEnd: Point | null;
  ticks: { y: number; label: string }[];
  labels: { x: number; text: string }[];
  monthMarks: number[];
  todayX: number;
};

function tenths(value: number): number {
  return Math.round(value * 10) / 10;
}

function coordinate(value: number): string {
  return tenths(value).toFixed(1);
}

export function formatWeight(kg: number): string {
  return tenths(kg).toFixed(1);
}

export function weightOn(entries: readonly WeightEntry[], day: Date): number | null {
  return entries.find((entry) => isSameDay(entry.day, day))?.weight ?? null;
}

// Typing keeps digits and one decimal point; a comma counts as the point. At most one decimal.
export function cleanWeightInput(text: string): string {
  let whole = '';
  let decimals: string | null = null;
  for (const character of text) {
    if (character === ',' || character === '.') {
      if (decimals === null) decimals = '';
    } else if (/^\d$/.test(character)) {
      if (decimals === null) {
        if (whole.length < MAX_WHOLE_DIGITS) whole += character;
      } else if (decimals.length < 1) {
        decimals += character;
      }
    }
  }
  if (decimals === null) return whole;
  return `${whole === '' ? '0' : whole}.${decimals}`;
}

export function parseWeightInput(text: string): number | null {
  const cleaned = cleanWeightInput(text);
  const value = Number(cleaned);
  return cleaned !== '' && value > 0 ? value : null;
}

export function earlierLine(entries: readonly WeightEntry[], today: Date): string | null {
  const end = startOfDay(today).getTime();
  const before = entries.filter((entry) => entry.day.getTime() < end);
  const last = before[before.length - 1];
  if (last === undefined) return null;
  const day = isSameDay(last.day, addDays(today, -1)) ? 'Yesterday' : shortDay(last.day, today);
  return `${day} ${formatWeight(last.weight)} kg`;
}

// The days a line covers: the last `count` days up to today, starting no earlier than the first weight.
export function weightDays(trend: WeightTrend, today: Date, count: number): WeightDay[] {
  const end = startOfDay(today);
  const start = addDays(end, -(count - 1));
  const first = trend.entries[0]?.day ?? null;
  const from = first !== null && first.getTime() > start.getTime() && first.getTime() <= end.getTime() ? first : start;
  const days: WeightDay[] = [];
  for (let day = from; day.getTime() <= end.getTime(); day = addDays(day, 1)) {
    days.push({
      day,
      weight: weightOn(trend.entries, day),
      trend: trend.trendOn(day),
      isToday: isSameDay(day, end),
    });
  }
  return days;
}

export function rangeDays(range: WeightRange): number {
  return RANGE_DAYS[range];
}

export function rangeTitle(days: readonly WeightDay[], range: WeightRange, today: Date): string {
  const first = days[0]?.day;
  if (first === undefined || days.length >= RANGE_DAYS[range]) return RANGE_TITLES[range];
  if (isSameDay(first, today)) return 'Today';
  return `Since ${first.getDate()} ${MONTHS[first.getMonth()]}`;
}

// A longer range is only offered when it shows a weight that the shorter one does not.
export function availableWeightRanges(entries: readonly WeightEntry[], today: Date): WeightRange[] {
  const end = startOfDay(today);
  const startOf = (range: WeightRange) => addDays(end, -(RANGE_DAYS[range] - 1)).getTime();
  return WEIGHT_RANGES.filter((range, index) => {
    if (index === 0) return true;
    const start = startOf(range);
    const shorter = startOf(WEIGHT_RANGES[index - 1]);
    return entries.some((entry) => entry.day.getTime() >= start && entry.day.getTime() < shorter);
  });
}

function xsOf(count: number, box: ChartBox): number[] {
  return Array.from({ length: count }, (_, index) =>
    count === 1 ? box.right : box.left + (index * (box.right - box.left)) / (count - 1),
  );
}

function straightPath(points: readonly Point[]): string {
  return points
    .map((point, index) => `${index === 0 ? 'M' : 'L'}${coordinate(point.x)},${coordinate(point.y)}`)
    .join(' ')
    .concat(points.length === 1 ? ` L${coordinate(points[0].x)},${coordinate(points[0].y)}` : '');
}

function smoothPath(points: readonly Point[]): string {
  if (points.length < 3) return straightPath(points);
  const start = `M${coordinate(points[0].x)},${coordinate(points[0].y)}`;
  const curves = points.slice(1).map((point, index) => {
    const before = points[Math.max(0, index - 1)];
    const from = points[index];
    const after = points[Math.min(points.length - 1, index + 2)];
    const c1 = `${coordinate(from.x + (point.x - before.x) / 6)},${coordinate(from.y + (point.y - before.y) / 6)}`;
    const c2 = `${coordinate(point.x - (after.x - from.x) / 6)},${coordinate(point.y - (after.y - from.y) / 6)}`;
    return `C${c1} ${c2} ${coordinate(point.x)},${coordinate(point.y)}`;
  });
  return `${start} ${curves.join(' ')}`;
}

export function weightSparkline(days: readonly WeightDay[], box: ChartBox): WeightSparkline | null {
  const xs = xsOf(days.length, box);
  const weights = days.flatMap((day) => (day.weight === null ? [] : [day.weight]));
  if (weights.length === 0) return null;
  const min = Math.min(...weights);
  const max = Math.max(...weights);
  const padding = Math.max((max - min) * FIT_PADDING, FIT_MIN_PADDING);
  const lo = min - padding;
  const hi = max + padding;
  const yOf = (value: number) => tenths(box.bottom - ((value - lo) / (hi - lo)) * (box.bottom - box.top));
  const points = days.flatMap((day, index) => (day.weight === null ? [] : [{ x: tenths(xs[index]), y: yOf(day.weight) }]));
  const line = straightPath(points);
  const first = points[0];
  const end = points[points.length - 1];
  const area =
    points.length > 1
      ? `${line} L${coordinate(end.x)},${coordinate(box.bottom)} L${coordinate(first.x)},${coordinate(box.bottom)} Z`
      : null;
  return { line, area, end };
}

function niceDomain(values: readonly number[]): { lo: number; hi: number; step: number } {
  const min = Math.min(...values);
  const max = Math.max(...values);
  for (const step of STEPS) {
    const floor = Math.floor(tenths(min / step)) * step;
    const lo = floor === min && min > 0 ? floor - step : floor;
    const hi = Math.max(Math.ceil(tenths(max / step)) * step, lo + MIN_INTERVALS * step);
    if ((hi - lo) / step <= MAX_INTERVALS) return { lo, hi, step };
  }
  const step = Math.ceil(max / MAX_INTERVALS);
  return { lo: 0, hi: step * MAX_INTERVALS, step };
}

function axisLabel(value: number): string {
  return Number.isInteger(tenths(value)) ? String(tenths(value)) : formatWeight(value);
}

function axisLabels(days: readonly WeightDay[], range: WeightRange, xs: readonly number[]) {
  const todayX = xs[xs.length - 1];
  const months = range !== '1M';
  const labels = days.slice(0, -1).flatMap((day, index) => {
    const x = xs[index];
    const date = day.day;
    if (todayX - x < TODAY_GAP) return [];
    if (months) return date.getDate() === 1 && x >= MONTH_EDGE ? [{ x: tenths(x), text: MONTHS[date.getMonth()] }] : [];
    if (x < LABEL_EDGE) return [];
    return date.getDay() === 1 ? [{ x: tenths(x), text: `${date.getDate()} ${MONTHS[date.getMonth()]}` }] : [];
  });
  return { labels, monthMarks: months ? labels.map((label) => label.x) : [] };
}

export function weightChart(days: readonly WeightDay[], range: WeightRange, box: ChartBox): WeightChart {
  const xs = xsOf(days.length, box);
  const values = days.flatMap((day) => [day.weight, day.trend].filter((value): value is number => value !== null));
  const domain = values.length === 0 ? { lo: 0, hi: 1, step: 1 } : niceDomain(values);
  const yOf = (value: number) =>
    tenths(box.bottom - ((value - domain.lo) / (domain.hi - domain.lo)) * (box.bottom - box.top));
  const weights = days.flatMap((day, index) => (day.weight === null ? [] : [{ x: tenths(xs[index]), y: yOf(day.weight) }]));
  const trends = days.flatMap((day, index) => (day.trend === null ? [] : [{ x: tenths(xs[index]), y: yOf(day.trend) }]));
  const ticks: { y: number; label: string }[] = [];
  if (values.length > 0) {
    for (let value = domain.lo; value <= domain.hi + domain.step / 100; value += domain.step) {
      ticks.push({ y: yOf(value), label: axisLabel(value) });
    }
  }
  const { labels, monthMarks } = axisLabels(days, range, xs);
  return {
    weightLine: weights.length > 0 ? straightPath(weights) : null,
    weightEnd: weights[weights.length - 1] ?? null,
    trendLine: trends.length > 0 ? smoothPath(trends) : null,
    trendEnd: trends[trends.length - 1] ?? null,
    ticks,
    labels,
    monthMarks,
    todayX: tenths(xs[xs.length - 1] ?? box.right),
  };
}

export function spokenWeights(days: readonly WeightDay[]): string {
  const logged = days.filter((day) => day.weight !== null);
  if (logged.length === 0) return 'No weights yet.';
  const last = logged[logged.length - 1];
  const trend = days[days.length - 1]?.trend ?? null;
  const weighed = `${logged.length} ${logged.length === 1 ? 'day' : 'days'} weighed, the last ${formatWeight(last.weight ?? 0)} kg`;
  return trend === null ? `${weighed}.` : `${weighed}, the trend ${formatWeight(trend)} kg.`;
}
