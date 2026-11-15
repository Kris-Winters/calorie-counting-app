import type { DaySummary } from '@/domain/shared/DaySummary';
import { isLogged } from '@/helpers/dashboard';
import { addDays, formatCalories, isSameDay, startOfDay, toDayKey } from '@/helpers/format';

export type TrendRange = '1W' | '1M' | '3M' | '6M';

export const TREND_RANGES: readonly TrendRange[] = ['1W', '1M', '3M', '6M'];

export const RANGE_NAMES: Record<TrendRange, string> = {
  '1W': '1 week',
  '1M': '1 month',
  '3M': '3 months',
  '6M': '6 months',
};

export type DayStatus = 'within' | 'over' | 'noGoal';

export type TrendDay = {
  day: Date;
  kcal: number;
  goal: number | null;
  logged: boolean;
  isToday: boolean;
  status: DayStatus | null;
  average: number | null;
};

export type DayKcal = { day: Date; kcal: number };

export type AgainstGoal = { kcal: number; side: 'under' | 'over' | 'on' };

export type TrendSummary = {
  average: number | null;
  from: Date | null;
  to: Date | null;
  highest: DayKcal | null;
  lowest: DayKcal | null;
  logged: number;
  counted: number;
  againstGoal: AgainstGoal | null;
};

export type ChartBox = { width: number; left: number; right: number; top: number; bottom: number };

export type ChartScale = 'nice' | 'fit';

export type ChartPoint = { index: number; x: number; y: number };

export type ChartDot = ChartPoint & { status: DayStatus };

export type TrendChart = {
  dots: ChartDot[];
  today: { x: number; y: number };
  lines: string[];
  areas: string[];
  lineEnd: { x: number; y: number } | null;
  goals: string[];
  hatch: { x: number; width: number; y: number }[];
  ticks: { y: number; label: string }[];
  goalPill: { y: number; label: string } | null;
  labels: { x: number; text: string }[];
  monthMarks: number[];
  pickable: ChartPoint[];
};

export type PickBubble = { left: number; top: number; lineFrom: number };

const RANGE_DAYS: Record<TrendRange, number> = { '1W': 7, '1M': 30, '3M': 91, '6M': 182 };
const AVERAGE_DAYS = 7;
const STEPS = [250, 500, 1000, 2000, 2500, 5000];
const MAX_INTERVALS = 4;
const FIT_PADDING = 0.12;
const FIT_MIN_PADDING = 40;
const PILL_CLEARANCE = 14;
const LABEL_EDGE = 16;
const MONTH_EDGE = 10;
const TODAY_GAP = 30;
const FULL_WEEKDAY_STEP = 40;
const LONE_HALF_COLUMN = 4;
const BUBBLE_GAP = 8;
const BUBBLE_BELOW = 12;
const STEADY = 0.9;
const MOSTLY = 0.5;
const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const COUNT_WORDS = [
  'No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve',
];
const STEADY_LINES: Record<TrendRange, string> = {
  '1W': 'A steady week. Keep it rolling!',
  '1M': 'A steady month. Keep it rolling!',
  '3M': 'Three months in. What a habit!',
  '6M': 'Half a year in. What a habit!',
};

function tenths(value: number): number {
  return Math.round(value * 10) / 10;
}

function coordinate(value: number): string {
  return tenths(value).toFixed(1);
}

function mean(values: readonly number[]): number | null {
  if (values.length === 0) return null;
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

function rangeStart(today: Date, range: TrendRange): Date {
  return addDays(startOfDay(today), -(RANGE_DAYS[range] - 1));
}

function loggedDaysBefore(summaries: readonly DaySummary[], today: Date): number[] {
  const end = startOfDay(today).getTime();
  return summaries
    .filter((summary) => isLogged(summary) && startOfDay(summary.day).getTime() < end)
    .map((summary) => startOfDay(summary.day).getTime());
}

export function trendWindow(today: Date, range: TrendRange): { from: Date; to: Date } {
  const to = startOfDay(today);
  return { from: addDays(rangeStart(to, range), -(AVERAGE_DAYS - 1)), to };
}

export function dayStatus(kcal: number, goal: number | null): DayStatus {
  if (goal === null) return 'noGoal';
  return kcal > goal ? 'over' : 'within';
}

export function trendDays(summaries: readonly DaySummary[], today: Date, range: TrendRange): TrendDay[] {
  const end = startOfDay(today);
  const byDay = new Map(summaries.map((summary) => [toDayKey(summary.day), summary]));
  const loggedKcal = (day: Date): number | null => {
    const summary = byDay.get(toDayKey(day));
    return summary !== undefined && isLogged(summary) ? summary.total.calories : null;
  };
  const logged = summaries
    .filter((summary) => isLogged(summary) && startOfDay(summary.day).getTime() <= end.getTime())
    .map((summary) => startOfDay(summary.day).getTime());
  const start = rangeStart(end, range);
  const first = logged.length > 0 ? Math.min(...logged) : null;
  const from = first !== null && first > start.getTime() ? new Date(first) : start;

  const days: TrendDay[] = [];
  for (let day = from; day.getTime() <= end.getTime(); day = addDays(day, 1)) {
    const summary = byDay.get(toDayKey(day));
    const isToday = isSameDay(day, end);
    const kcal = summary?.total.calories ?? 0;
    const goal = summary?.goal?.calories ?? null;
    const dayLogged = summary !== undefined && isLogged(summary);
    const week = Array.from({ length: AVERAGE_DAYS }, (_, back) => loggedKcal(addDays(day, -back)));
    days.push({
      day,
      kcal,
      goal,
      logged: dayLogged,
      isToday,
      status: dayLogged ? dayStatus(kcal, goal) : null,
      average: isToday ? null : mean(week.filter((value): value is number => value !== null)),
    });
  }
  return days;
}

function extreme(days: readonly TrendDay[], better: (a: number, b: number) => boolean): DayKcal | null {
  return days.reduce<DayKcal | null>(
    (best, day) => (best === null || better(day.kcal, best.kcal) ? { day: day.day, kcal: day.kcal } : best),
    null,
  );
}

export function trendSummary(days: readonly TrendDay[]): TrendSummary {
  const before = days.filter((day) => !day.isToday);
  const logged = before.filter((day) => day.logged);
  const differences = logged.flatMap((day) => (day.goal === null ? [] : [day.kcal - day.goal]));
  const difference = mean(differences);
  const rounded = difference === null ? null : Math.round(difference);
  return {
    average: mean(logged.map((day) => day.kcal)),
    from: before.length > 0 ? before[0].day : null,
    to: before.length > 0 ? before[before.length - 1].day : null,
    highest: extreme(logged, (a, b) => a > b),
    lowest: extreme(logged, (a, b) => a < b),
    logged: logged.length,
    counted: before.length,
    againstGoal:
      rounded === null
        ? null
        : { kcal: Math.abs(rounded), side: rounded < 0 ? 'under' : rounded > 0 ? 'over' : 'on' },
  };
}

export function availableRanges(summaries: readonly DaySummary[], today: Date): TrendRange[] {
  const logged = loggedDaysBefore(summaries, today);
  return TREND_RANGES.filter((range, index) => {
    if (index === 0) return true;
    const start = rangeStart(today, range).getTime();
    const shorter = rangeStart(today, TREND_RANGES[index - 1]).getTime();
    return logged.some((day) => day >= start && day < shorter);
  });
}

export function defaultRange(available: readonly TrendRange[]): TrendRange {
  return available.includes('1M') ? '1M' : '1W';
}

function isFirstDays(days: readonly TrendDay[], range: TrendRange): boolean {
  return days.length < RANGE_DAYS[range];
}

export function rangeLabel(from: Date, to: Date, today: Date): string {
  const year = (day: Date) => (day.getFullYear() === today.getFullYear() ? '' : ` ${day.getFullYear()}`);
  const end = `${to.getDate()} ${MONTHS[to.getMonth()]}${year(to)}`;
  if (isSameDay(from, to)) return end;
  if (from.getFullYear() !== to.getFullYear()) {
    return `${from.getDate()} ${MONTHS[from.getMonth()]} ${from.getFullYear()} – ${end}`;
  }
  if (from.getMonth() === to.getMonth()) return `${from.getDate()} – ${end}`;
  return `${from.getDate()} ${MONTHS[from.getMonth()]} – ${end}`;
}

export function shortDay(day: Date, today: Date): string {
  const year = day.getFullYear() === today.getFullYear() ? '' : ` ${day.getFullYear()}`;
  return `${WEEKDAYS[day.getDay()]} ${day.getDate()} ${MONTHS[day.getMonth()]}${year}`;
}

export function trendCaption(days: readonly TrendDay[], range: TrendRange): string {
  if (!isFirstDays(days, range)) return `A day, last ${RANGE_DAYS[range]} days`;
  const counted = days.length - 1;
  return counted === 1 ? 'A day, first day' : `A day, first ${counted} days`;
}

function countWord(count: number): string {
  return count < COUNT_WORDS.length ? COUNT_WORDS[count] : String(count);
}

export function trendBurgerLine(days: readonly TrendDay[], range: TrendRange): string {
  const summary = trendSummary(days);
  if (summary.logged === 0) {
    return days[days.length - 1]?.logged ? "Today's in. Your trend starts tomorrow." : 'One meal is all it takes to start!';
  }
  if (isFirstDays(days, range)) return `${countWord(days.length)} days in. Nice start!`;
  const share = summary.logged / summary.counted;
  if (share >= STEADY) {
    if (days.some((day) => day.goal !== null)) return STEADY_LINES[range];
    return summary.logged === summary.counted ? 'Every day logged. Nice!' : 'Nearly every day logged. Nice!';
  }
  if (share >= MOSTLY) return 'Most days logged. Keep going!';
  return 'Every day you log sharpens the line.';
}

function niceDomain(values: readonly number[]): { lo: number; hi: number; step: number } {
  const min = Math.min(...values);
  const max = Math.max(...values);
  for (const step of STEPS) {
    const floor = Math.floor(min / step) * step;
    const lo = floor === min && min > 0 ? floor - step : floor;
    const ceiling = Math.ceil(max / step) * step;
    const hi = ceiling === max ? ceiling + step : ceiling;
    if ((hi - lo) / step <= MAX_INTERVALS) return { lo, hi, step };
  }
  const step = Math.ceil(max / MAX_INTERVALS / 1000) * 1000;
  return { lo: 0, hi: step * MAX_INTERVALS, step };
}

function fitDomain(values: readonly number[]): { lo: number; hi: number } {
  const min = Math.min(...values);
  const max = Math.max(...values);
  const padding = Math.max((max - min) * FIT_PADDING, FIT_MIN_PADDING);
  return { lo: min - padding, hi: max + padding };
}

export function monotonePath(points: readonly { x: number; y: number }[]): string {
  if (points.length === 0) return '';
  const start = `M${coordinate(points[0].x)},${coordinate(points[0].y)}`;
  if (points.length === 1) return `${start} L${coordinate(points[0].x)},${coordinate(points[0].y)}`;
  const slopes = points.slice(1).map((point, index) => (point.y - points[index].y) / (point.x - points[index].x));
  const tangents = points.map((_, index) => {
    if (index === 0) return slopes[0];
    if (index === points.length - 1) return slopes[slopes.length - 1];
    const before = slopes[index - 1];
    const after = slopes[index];
    if (before * after <= 0) return 0;
    const width = points[index + 1].x - points[index - 1].x;
    const blended =
      (before * (points[index + 1].x - points[index].x) + after * (points[index].x - points[index - 1].x)) / width;
    return Math.sign(before) * Math.min(Math.abs(before), Math.abs(after), Math.abs(blended) / 2) * 2;
  });
  const curves = points.slice(1).map((point, index) => {
    const from = points[index];
    const third = (point.x - from.x) / 3;
    const c1 = `${coordinate(from.x + third)},${coordinate(from.y + tangents[index] * third)}`;
    const c2 = `${coordinate(point.x - third)},${coordinate(point.y - tangents[index + 1] * third)}`;
    return `C${c1} ${c2} ${coordinate(point.x)},${coordinate(point.y)}`;
  });
  return `${start} ${curves.join(' ')}`;
}

function axisLabels(
  days: readonly TrendDay[],
  range: TrendRange,
  xs: readonly number[],
): { labels: { x: number; text: string }[]; monthMarks: number[] } {
  const step = xs.length > 1 ? xs[1] - xs[0] : 0;
  const todayX = xs[xs.length - 1];
  const months = range === '3M' || range === '6M';
  const labels = days.slice(0, -1).flatMap((day, index) => {
    const x = xs[index];
    const date = day.day;
    if (todayX - x < TODAY_GAP) return [];
    if (months) {
      return date.getDate() === 1 && x >= MONTH_EDGE ? [{ x, text: MONTHS[date.getMonth()] }] : [];
    }
    if (x < LABEL_EDGE) return [];
    if (range === '1W') {
      const weekday = WEEKDAYS[date.getDay()];
      return [{ x, text: step >= FULL_WEEKDAY_STEP ? `${weekday} ${date.getDate()}` : weekday }];
    }
    return date.getDay() === 1 ? [{ x, text: `${date.getDate()} ${MONTHS[date.getMonth()]}` }] : [];
  });
  return { labels, monthMarks: months ? labels.map((label) => label.x) : [] };
}

function goalPaths(days: readonly TrendDay[], xs: readonly number[], yOf: (value: number) => number): string[] {
  const last = days.length - 1;
  const leftEdge = (index: number) => (index === 0 ? xs[0] : (xs[index - 1] + xs[index]) / 2);
  const rightEdge = (index: number) => (index === last ? xs[last] : (xs[index] + xs[index + 1]) / 2);
  const paths: string[] = [];
  let path: string | null = null;
  days.forEach((day, index) => {
    if (day.goal === null) return;
    const y = coordinate(yOf(day.goal));
    const previous = index > 0 ? days[index - 1].goal : null;
    if (path === null || previous === null) path = `M${coordinate(leftEdge(index))},${y}`;
    else if (previous !== day.goal) path += ` H${coordinate(leftEdge(index))} V${y}`;
    const next = index < last ? days[index + 1].goal : null;
    if (next === null) {
      paths.push(`${path} H${coordinate(rightEdge(index))}`);
      path = null;
    }
  });
  return paths;
}

function hatchColumns(
  days: readonly TrendDay[],
  xs: readonly number[],
  yOf: (value: number) => number,
): { x: number; width: number; y: number }[] {
  const last = days.length - 1;
  const half = xs.length > 1 ? (xs[1] - xs[0]) / 2 : LONE_HALF_COLUMN;
  return days.flatMap((day, index) => {
    if (day.goal === null) return [];
    const left = index === 0 ? xs[0] - half : (xs[index - 1] + xs[index]) / 2;
    const right = index === last ? xs[last] + half : (xs[index] + xs[index + 1]) / 2;
    return [{ x: tenths(left), width: tenths(right - left), y: tenths(yOf(day.goal)) }];
  });
}

function averageSegments(days: readonly TrendDay[], xs: readonly number[], yOf: (value: number) => number) {
  const segments: { x: number; y: number }[][] = [];
  let current: { x: number; y: number }[] = [];
  days.forEach((day, index) => {
    if (day.isToday || day.average === null) {
      if (current.length > 0) segments.push(current);
      current = [];
      return;
    }
    current.push({ x: tenths(xs[index]), y: tenths(yOf(day.average)) });
  });
  if (current.length > 0) segments.push(current);
  return segments;
}

export function trendChart(
  days: readonly TrendDay[],
  range: TrendRange,
  box: ChartBox,
  scale: ChartScale = 'nice',
): TrendChart {
  const count = days.length;
  const xs = days.map((_, index) =>
    count === 1 ? box.right : box.left + (index * (box.right - box.left)) / (count - 1),
  );
  const averages = days.flatMap((day) => (day.average === null ? [] : [day.average]));
  const goals = days.flatMap((day) => (day.goal === null ? [] : [day.goal]));
  const kcals = days.flatMap((day) => (day.logged ? [day.kcal] : []));
  const values = scale === 'nice' ? [...kcals, ...averages, ...goals] : [...averages, ...goals];
  const domain = values.length === 0 ? { lo: 0, hi: 1, step: 1 } : scale === 'nice' ? niceDomain(values) : fitDomain(values);
  const yOf = (value: number) =>
    tenths(box.bottom - ((value - domain.lo) / (domain.hi - domain.lo)) * (box.bottom - box.top));

  const todayDay = days[count - 1];
  const todayGoal = todayDay?.goal ?? null;
  const goalPill =
    scale === 'nice' && todayGoal !== null ? { y: yOf(todayGoal), label: formatCalories(todayGoal) } : null;
  const ticks: { y: number; label: string }[] = [];
  if (scale === 'nice' && 'step' in domain && values.length > 0) {
    for (let value = domain.lo + domain.step; value <= domain.hi; value += domain.step) {
      const y = yOf(value);
      if (goalPill === null || Math.abs(y - goalPill.y) >= PILL_CLEARANCE) ticks.push({ y, label: formatCalories(value) });
    }
  }
  const segments = averageSegments(days, xs, yOf);
  const lastSegment = segments[segments.length - 1];
  const { labels, monthMarks } = scale === 'nice' ? axisLabels(days, range, xs) : { labels: [], monthMarks: [] };

  return {
    dots: days.flatMap((day, index) =>
      day.logged && !day.isToday && day.status !== null
        ? [{ index, x: tenths(xs[index]), y: yOf(day.kcal), status: day.status }]
        : [],
    ),
    today: { x: tenths(xs[count - 1]), y: todayDay?.logged ? yOf(todayDay.kcal) : box.bottom },
    lines: segments.map(monotonePath),
    areas: segments.map((points) => {
      const first = points[0];
      const last = points[points.length - 1];
      return `${monotonePath(points)} L${coordinate(last.x)},${coordinate(box.bottom)} L${coordinate(first.x)},${coordinate(box.bottom)} Z`;
    }),
    lineEnd: lastSegment === undefined ? null : lastSegment[lastSegment.length - 1],
    goals: goalPaths(days, xs, yOf),
    hatch: hatchColumns(days, xs, yOf),
    ticks,
    goalPill,
    labels: labels.map((label) => ({ x: tenths(label.x), text: label.text })),
    monthMarks: monthMarks.map(tenths),
    pickable: days.flatMap((day, index) => (day.logged ? [{ index, x: tenths(xs[index]), y: yOf(day.kcal) }] : [])),
  };
}

export function nearestPick(pickable: readonly ChartPoint[], x: number): number | null {
  const nearest = pickable.reduce<ChartPoint | null>(
    (best, point) => (best === null || Math.abs(point.x - x) < Math.abs(best.x - x) ? point : best),
    null,
  );
  return nearest === null ? null : nearest.index;
}

export function stepPick(pickable: readonly ChartPoint[], current: number | null, direction: 1 | -1): number | null {
  if (pickable.length === 0) return null;
  const position = pickable.findIndex((point) => point.index === current);
  if (position === -1) return pickable[pickable.length - 1].index;
  const next = Math.min(Math.max(position + direction, 0), pickable.length - 1);
  return pickable[next].index;
}

export function pickBubble(
  point: { x: number; y: number },
  chartWidth: number,
  bubble: { width: number; height: number; top: number },
): PickBubble {
  const left = Math.min(Math.max(point.x - bubble.width / 2, 0), chartWidth - bubble.width);
  const fitsAbove = point.y >= bubble.top + bubble.height + BUBBLE_GAP;
  const top = fitsAbove ? bubble.top : point.y + BUBBLE_BELOW;
  return { left: tenths(left), top: tenths(top), lineFrom: fitsAbove ? bubble.top + bubble.height : point.y };
}

export function spokenTrend(days: readonly TrendDay[]): string {
  const summary = trendSummary(days);
  if (summary.logged === 0) return 'Nothing logged before today yet.';
  const before = days.filter((day) => !day.isToday);
  const latest = [...before].reverse().find((day) => day.average !== null)?.average ?? null;
  const within = before.filter((day) => day.status === 'within').length;
  const over = before.filter((day) => day.status === 'over').length;
  const goal = days[days.length - 1].goal;
  const parts = [`${summary.logged} of ${summary.counted} ${summary.counted === 1 ? 'day' : 'days'} logged`];
  if (latest !== null) parts.push(`the 7-day average is ${formatCalories(latest)} kcal`);
  if (goal !== null) parts.push(`the goal is ${formatCalories(goal)} kcal`);
  if (within + over > 0) parts.push(`${within} within the goal, ${over} over`);
  return `${parts.join(', ')}.`;
}
