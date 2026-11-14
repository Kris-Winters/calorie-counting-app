const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const WEEKDAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function startOfDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

export function addDays(day: Date, days: number): Date {
  return new Date(day.getFullYear(), day.getMonth(), day.getDate() + days);
}

export function isSameDay(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

export function startOfWeek(day: Date): Date {
  return addDays(day, -((day.getDay() + 6) % 7));
}

export function toDayKey(day: Date): string {
  const month = String(day.getMonth() + 1).padStart(2, '0');
  const date = String(day.getDate()).padStart(2, '0');
  return `${day.getFullYear()}-${month}-${date}`;
}

export function fromDayKey(text: string): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(text);
  if (!match) return null;
  const [year, month, date] = [Number(match[1]), Number(match[2]) - 1, Number(match[3])];
  const day = new Date(year, month, date);
  return day.getFullYear() === year && day.getMonth() === month && day.getDate() === date ? day : null;
}

export function formatWeek(day: Date): string {
  const monday = startOfWeek(day);
  const sunday = addDays(monday, 6);
  const withYear = sunday.getFullYear() !== new Date().getFullYear();
  const end = `${sunday.getDate()} ${MONTHS[sunday.getMonth()]}${withYear ? ` ${sunday.getFullYear()}` : ''}`;
  let start = String(monday.getDate());
  if (monday.getFullYear() !== sunday.getFullYear()) {
    start += ` ${MONTHS[monday.getMonth()]}${withYear ? ` ${monday.getFullYear()}` : ''}`;
  } else if (monday.getMonth() !== sunday.getMonth()) {
    start += ` ${MONTHS[monday.getMonth()]}`;
  }
  return `${start} – ${end}`;
}

export function formatDay(day: Date): string {
  const today = startOfDay(new Date());
  const ago = Math.round((today.getTime() - startOfDay(day).getTime()) / 86_400_000);
  if (ago === 0) return 'Today';
  if (ago === 1) return 'Yesterday';
  const base = `${WEEKDAYS[day.getDay()]} ${day.getDate()} ${MONTHS[day.getMonth()]}`;
  return day.getFullYear() === today.getFullYear() ? base : `${base} ${day.getFullYear()}`;
}

export function formatWeekday(day: Date): string {
  return WEEKDAY_NAMES[day.getDay()];
}

export function formatLongDay(day: Date, today: Date): string {
  const base = `${WEEKDAY_NAMES[day.getDay()]} ${day.getDate()} ${MONTHS[day.getMonth()]}`;
  return day.getFullYear() === today.getFullYear() ? base : `${base} ${day.getFullYear()}`;
}

export function formatTime(date: Date): string {
  const hours = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');
  return `${hours}:${minutes}`;
}

function groupThousands(whole: number): string {
  return String(whole).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
}

export function formatCalories(calories: number): string {
  return groupThousands(Math.round(calories));
}

export function formatGrams(grams: number): string {
  return String(Math.round(grams * 10) / 10);
}

function wholeGrams(grams: number): number {
  // A sum of decimals carries float noise (0.1 + 4.6 + 2.8 = 7.499999999999999); clear it before rounding.
  return Math.round(Math.round(grams * 1_000_000) / 1_000_000);
}

export function formatWholeGrams(grams: number): string {
  return groupThousands(wholeGrams(grams));
}

export type GramsAgainstGoal = { eaten: number; goal: number; over: boolean; difference: number };

export function gramsAgainstGoal(eaten: number, goal: number): GramsAgainstGoal {
  const wholeEaten = wholeGrams(eaten);
  const wholeGoal = wholeGrams(goal);
  return {
    eaten: wholeEaten,
    goal: wholeGoal,
    over: wholeEaten > wholeGoal,
    difference: Math.abs(wholeGoal - wholeEaten),
  };
}

const QUARTERS: Record<number, string> = { 25: '¼', 50: '½', 75: '¾' };

export function formatPortion(portion: number): string {
  const hundredths = Math.round(portion * 100);
  const whole = Math.floor(hundredths / 100);
  const quarter = QUARTERS[hundredths % 100];
  if (hundredths % 100 === 0) return String(whole);
  if (quarter) return whole === 0 ? quarter : `${whole}${quarter}`;
  return String(Math.round(portion * 10) / 10);
}

export function formatNumberInput(value: number): string {
  return String(Math.round(value * 10) / 10);
}

export function parseNumberInput(text: string, label: string): number {
  const normalized = text.trim().replace(',', '.');
  if (normalized === '') {
    return 0;
  }
  if (!/^-?\d*\.?\d+$|^-?\d+\.$/.test(normalized)) {
    throw new Error(`${label} must be a number.`);
  }
  return Number(normalized);
}
