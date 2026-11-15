import {
  MICRONUTRIENT_KEYS,
  type MicronutrientAmounts,
  type MicronutrientKey,
  Micronutrients,
} from '@/domain/shared/Micronutrients';

const COLUMN_OF: Record<MicronutrientKey, string> = {
  caffeine: 'caffeine',
  fibre: 'fibre',
  sugar: 'sugar',
  salt: 'salt',
  vitaminC: 'vitamin_c',
  vitaminD: 'vitamin_d',
  vitaminB12: 'vitamin_b12',
  calcium: 'calcium',
  iron: 'iron',
  magnesium: 'magnesium',
  potassium: 'potassium',
  zinc: 'zinc',
};

export const MICRONUTRIENT_COLUMNS: readonly string[] = MICRONUTRIENT_KEYS.map((key) => COLUMN_OF[key]);

export type MicronutrientRow = Record<string, unknown>;

export function microValues(micros: Micronutrients): (number | null)[] {
  return MICRONUTRIENT_KEYS.map((key) => micros[key]);
}

export function microsFromRow(row: MicronutrientRow): Micronutrients {
  const amounts: MicronutrientAmounts = {};
  for (const key of MICRONUTRIENT_KEYS) {
    const value = row[COLUMN_OF[key]];
    amounts[key] = typeof value === 'number' ? value : null;
  }
  return new Micronutrients(amounts);
}
