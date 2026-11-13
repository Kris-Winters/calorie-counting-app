const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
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

export function formatDay(day: Date): string {
  const today = startOfDay(new Date());
  const ago = Math.round((today.getTime() - startOfDay(day).getTime()) / 86_400_000);
  if (ago === 0) return 'Today';
  if (ago === 1) return 'Yesterday';
  const base = `${WEEKDAYS[day.getDay()]} ${day.getDate()} ${MONTHS[day.getMonth()]}`;
  return day.getFullYear() === today.getFullYear() ? base : `${base} ${day.getFullYear()}`;
}

export function formatTime(date: Date): string {
  const hours = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');
  return `${hours}:${minutes}`;
}

export function formatCalories(calories: number): string {
  return String(Math.round(calories)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
}

export function formatGrams(grams: number): string {
  return String(Math.round(grams * 10) / 10);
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
