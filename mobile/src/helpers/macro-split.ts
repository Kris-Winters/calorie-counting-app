export type MacroGrams = { protein: number; carbs: number; fat: number };

export type MacroSplit = { protein: number; carbs: number; fat: number };

const KCAL_PER_GRAM = { protein: 4, carbs: 4, fat: 9 } as const;

const ORDER = ['protein', 'carbs', 'fat'] as const;

export function macroCalories(grams: MacroGrams): number {
  const total = ORDER.reduce((sum, macro) => sum + Math.max(0, grams[macro]) * KCAL_PER_GRAM[macro], 0);
  return Math.round(Math.round(total * 1_000_000) / 1_000_000);
}

export function macroSplit(grams: MacroGrams): MacroSplit | null {
  const energy = ORDER.map((macro) => Math.max(0, grams[macro]) * KCAL_PER_GRAM[macro]);
  const total = energy.reduce((sum, value) => sum + value, 0);
  if (!(total > 0)) return null;

  const exact = energy.map((value) => (value / total) * 100);
  const shares = exact.map(Math.floor);
  const byRemainder = ORDER.map((_, index) => index).sort(
    (a, b) => exact[b] - shares[b] - (exact[a] - shares[a]) || a - b,
  );
  let missing = 100 - shares.reduce((sum, value) => sum + value, 0);
  for (const index of byRemainder) {
    if (missing <= 0) break;
    shares[index] += 1;
    missing -= 1;
  }
  return { protein: shares[0], carbs: shares[1], fat: shares[2] };
}
