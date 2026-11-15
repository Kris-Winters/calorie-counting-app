export const MICRONUTRIENT_KEYS = [
  'caffeine',
  'fibre',
  'sugar',
  'salt',
  'vitaminC',
  'vitaminD',
  'vitaminB12',
  'calcium',
  'iron',
  'magnesium',
  'potassium',
  'zinc',
] as const;

export type MicronutrientKey = (typeof MICRONUTRIENT_KEYS)[number];

export type MicronutrientAmounts = Partial<Record<MicronutrientKey, number | null>>;

export class Micronutrients {
  readonly caffeine: number | null;
  readonly fibre: number | null;
  readonly sugar: number | null;
  readonly salt: number | null;
  readonly vitaminC: number | null;
  readonly vitaminD: number | null;
  readonly vitaminB12: number | null;
  readonly calcium: number | null;
  readonly iron: number | null;
  readonly magnesium: number | null;
  readonly potassium: number | null;
  readonly zinc: number | null;

  constructor(amounts: MicronutrientAmounts = {}) {
    this.caffeine = amount(amounts.caffeine);
    this.fibre = amount(amounts.fibre);
    this.sugar = amount(amounts.sugar);
    this.salt = amount(amounts.salt);
    this.vitaminC = amount(amounts.vitaminC);
    this.vitaminD = amount(amounts.vitaminD);
    this.vitaminB12 = amount(amounts.vitaminB12);
    this.calcium = amount(amounts.calcium);
    this.iron = amount(amounts.iron);
    this.magnesium = amount(amounts.magnesium);
    this.potassium = amount(amounts.potassium);
    this.zinc = amount(amounts.zinc);
    Object.freeze(this);
  }
}

function amount(value: number | null | undefined): number | null {
  if (value === undefined || value === null) {
    return null;
  }
  if (!Number.isFinite(value)) {
    throw new Error('A micronutrient must be a number or empty.');
  }
  if (value < 0) {
    throw new Error('A micronutrient cannot be negative.');
  }
  return value;
}

function clean(value: number): number {
  return Math.round(value * 1e6) / 1e6;
}

export function multiplyMicros(micros: Micronutrients, portion: number): Micronutrients {
  const amounts: MicronutrientAmounts = {};
  for (const key of MICRONUTRIENT_KEYS) {
    const known = micros[key];
    amounts[key] = known === null ? null : clean(known * portion);
  }
  return new Micronutrients(amounts);
}

export function addUpMicros(list: readonly Micronutrients[]): Micronutrients {
  const amounts: MicronutrientAmounts = {};
  for (const key of MICRONUTRIENT_KEYS) {
    const known = list.map((micros) => micros[key]).filter((value) => value !== null);
    amounts[key] = known.length === 0 ? null : clean(known.reduce((total, value) => total + value, 0));
  }
  return new Micronutrients(amounts);
}
