import type { DaySummary } from '@/domain/shared/DaySummary';
import type { MicronutrientKey } from '@/domain/shared/Micronutrients';

export type MicronutrientUnit = 'g' | 'mg' | 'µg';

export const MICRONUTRIENTS: readonly { key: MicronutrientKey; label: string; unit: MicronutrientUnit }[] = [
  { key: 'caffeine', label: 'Caffeine', unit: 'mg' },
  { key: 'fibre', label: 'Fibre', unit: 'g' },
  { key: 'sugar', label: 'Sugar', unit: 'g' },
  { key: 'salt', label: 'Salt', unit: 'g' },
  { key: 'vitaminC', label: 'Vitamin C', unit: 'mg' },
  { key: 'vitaminD', label: 'Vitamin D', unit: 'µg' },
  { key: 'vitaminB12', label: 'Vitamin B12', unit: 'µg' },
  { key: 'calcium', label: 'Calcium', unit: 'mg' },
  { key: 'iron', label: 'Iron', unit: 'mg' },
  { key: 'magnesium', label: 'Magnesium', unit: 'mg' },
  { key: 'potassium', label: 'Potassium', unit: 'mg' },
  { key: 'zinc', label: 'Zinc', unit: 'mg' },
];

export const TILE_MICRONUTRIENTS: readonly MicronutrientKey[] = ['caffeine', 'fibre', 'sugar', 'salt'];

const SPOKEN_UNITS: Record<MicronutrientUnit, string> = { g: 'grams', mg: 'milligrams', µg: 'micrograms' };

export function spokenUnit(unit: MicronutrientUnit): string {
  return SPOKEN_UNITS[unit];
}

export type MicroBar = { kind: 'future' } | { kind: 'unknown' } | { kind: 'known'; height: number };

export function microWeekBars(
  summaries: readonly DaySummary[],
  today: Date,
  key: MicronutrientKey,
  maxHeight: number,
  minHeight: number,
): MicroBar[] {
  const amounts = summaries.map((summary) =>
    summary.day.getTime() > today.getTime() ? undefined : summary.total.micros[key],
  );
  const largest = Math.max(0, ...amounts.map((amount) => amount ?? 0));
  return amounts.map((amount): MicroBar => {
    if (amount === undefined) return { kind: 'future' };
    if (amount === null) return { kind: 'unknown' };
    const height = largest === 0 ? 0 : (amount / largest) * maxHeight;
    return { kind: 'known', height: Math.max(minHeight, Math.round(height * 10) / 10) };
  });
}
