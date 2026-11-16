import { ActivityLevel } from '@/coaching/domain/coach-profile/ActivityLevel';
import { Aim } from '@/coaching/domain/coach-profile/Aim';
import { DietStyle } from '@/coaching/domain/coach-profile/DietStyle';
import { ProteinLevel } from '@/coaching/domain/coach-profile/ProteinLevel';
import { Sex } from '@/coaching/domain/coach-profile/Sex';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

type Goal = { calories: number; protein: number; carbs: number; fat: number };

export const SEXES = [
  { value: Sex.MALE, label: 'Male' },
  { value: Sex.FEMALE, label: 'Female' },
] as const;

export const ACTIVITY_LEVELS = [
  { value: ActivityLevel.SEDENTARY, label: 'Sedentary', about: 'A desk job, little walking' },
  { value: ActivityLevel.LIGHTLY_ACTIVE, label: 'Lightly active', about: 'On your feet a bit, or sport 1–3 days' },
  { value: ActivityLevel.ACTIVE, label: 'Active', about: 'Sport 3–5 days a week' },
  { value: ActivityLevel.VERY_ACTIVE, label: 'Very active', about: 'Hard sport or a physical job, most days' },
] as const;

export const AIMS = [
  { value: Aim.LOSE, label: 'Lose weight', about: 'Eat a little under what you burn' },
  { value: Aim.MAINTAIN, label: 'Maintain', about: 'Eat what you burn' },
  { value: Aim.GAIN, label: 'Gain weight', about: 'Eat a little over what you burn' },
] as const;

export const PROTEIN_LEVELS = [
  { value: ProteinLevel.LOWER, label: 'A bit lower' },
  { value: ProteinLevel.OPTIMAL, label: 'Optimal' },
  { value: ProteinLevel.HIGHER, label: 'A bit higher' },
] as const;

export const DIET_STYLES = [
  { value: DietStyle.BALANCED, label: 'Balanced' },
  { value: DietStyle.LOW_FAT, label: 'Low fat' },
  { value: DietStyle.LOW_CARB, label: 'Low carb' },
  { value: DietStyle.KETO, label: 'Keto' },
] as const;

export const PACE_LIMITS = {
  [Aim.LOSE]: { least: 0.1, most: 1.0, start: 0.5 },
  [Aim.GAIN]: { least: 0.05, most: 0.5, start: 0.25 },
} as const;

export const HEIGHT_LIMITS = { least: 100, most: 250 } as const;

export function labelOf<T extends string>(list: readonly { value: T; label: string }[], value: T): string {
  return list.find((option) => option.value === value)?.label ?? value;
}

export function formatPace(pace: number): string {
  const hundredths = Math.round(pace * 100);
  return hundredths % 10 === 0 ? (hundredths / 100).toFixed(1) : (hundredths / 100).toFixed(2);
}

export function stepPace(pace: number, steps: number): number {
  return Math.round(pace * 20 + steps) / 20;
}

export function formatBirthDate(day: Date): string {
  return `${day.getDate()} ${MONTHS[day.getMonth()]} ${day.getFullYear()}`;
}

export function ageOn(birthDate: Date, today: Date): number {
  const years = today.getFullYear() - birthDate.getFullYear();
  const hadBirthday =
    today.getMonth() > birthDate.getMonth() ||
    (today.getMonth() === birthDate.getMonth() && today.getDate() >= birthDate.getDate());
  return hadBirthday ? years : years - 1;
}

export function formatWeekSpan(monday: Date): string {
  const sunday = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + 6);
  const first = monday.getMonth() === sunday.getMonth() ? `${monday.getDate()}` : `${monday.getDate()} ${MONTHS[monday.getMonth()]}`;
  return `${first} – ${sunday.getDate()} ${MONTHS[sunday.getMonth()]}`;
}

// A proposal that reads the same as the goal in whole numbers leaves nothing to choose.
export function sameGoal(proposal: Goal, goal: Goal | null): boolean {
  if (goal === null) return false;
  return (
    proposal.calories === Math.round(goal.calories) &&
    proposal.protein === Math.round(goal.protein) &&
    proposal.carbs === Math.round(goal.carbs) &&
    proposal.fat === Math.round(goal.fat)
  );
}

export function parseWholeInput(text: string): number | null {
  const digits = text.replace(/\D/g, '');
  return digits === '' ? null : Number(digits);
}
