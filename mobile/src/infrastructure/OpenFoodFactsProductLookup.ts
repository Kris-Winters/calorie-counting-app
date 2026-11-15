import type { Barcode } from '@/domain/product/Barcode';
import { Product } from '@/domain/product/Product';
import type { ProductLookup } from '@/domain/product/ProductLookup';
import { Unit } from '@/domain/product/Unit';
import {
  MICRONUTRIENT_KEYS,
  type MicronutrientAmounts,
  type MicronutrientKey,
  Micronutrients,
} from '@/domain/shared/Micronutrients';
import { Nutrition } from '@/domain/shared/Nutrition';

// API v3.4 is the last version that still answers with the flat "nutriments" object; from v3.5 on it is empty.
const API_URL = 'https://world.openfoodfacts.org/api/v3.4/product/';
const FIELDS = 'product_name,nutriments,serving_quantity,serving_quantity_unit,product_quantity_unit';
const USER_AGENT = 'calorie-counting-app/1.0 (personal use)';
const TIMEOUT_MS = 10_000;
const GENERIC_FAILURE = 'Something went wrong while looking up this barcode; try again.';

// Open Food Facts keeps every value per 100 g in grams; the app keeps some in mg or µg.
const MICRONUTRIENT_SOURCES: Record<MicronutrientKey, { field: string; factor: number }> = {
  caffeine: { field: 'caffeine_100g', factor: 1_000 },
  fibre: { field: 'fiber_100g', factor: 1 },
  sugar: { field: 'sugars_100g', factor: 1 },
  salt: { field: 'salt_100g', factor: 1 },
  vitaminC: { field: 'vitamin-c_100g', factor: 1_000 },
  vitaminD: { field: 'vitamin-d_100g', factor: 1_000_000 },
  vitaminB12: { field: 'vitamin-b12_100g', factor: 1_000_000 },
  calcium: { field: 'calcium_100g', factor: 1_000 },
  iron: { field: 'iron_100g', factor: 1_000 },
  magnesium: { field: 'magnesium_100g', factor: 1_000 },
  potassium: { field: 'potassium_100g', factor: 1_000 },
  zinc: { field: 'zinc_100g', factor: 1_000 },
};

const QUANTITY_UNITS = new Map<string, { unit: Unit; factor: number }>([
  ['g', { unit: Unit.GRAM, factor: 1 }],
  ['kg', { unit: Unit.GRAM, factor: 1_000 }],
  ['ml', { unit: Unit.MILLILITRE, factor: 1 }],
  ['cl', { unit: Unit.MILLILITRE, factor: 10 }],
  ['l', { unit: Unit.MILLILITRE, factor: 1_000 }],
]);

type Answer =
  | { kind: 'answered'; status: number; body: string }
  | { kind: 'timedOut' }
  | { kind: 'unreachable' };

export class OpenFoodFactsProductLookup implements ProductLookup {
  async find(barcode: Barcode): Promise<Product | null> {
    const answer = await this.send(barcode);
    if (answer.kind === 'timedOut') {
      throw new Error('Open Food Facts took too long to answer; check your connection and try again.');
    }
    if (answer.kind === 'unreachable') {
      throw new Error('Open Food Facts could not be reached; check your internet connection and try again.');
    }
    if (answer.status === 404) {
      return null;
    }
    if (answer.status === 429) {
      throw new Error('Open Food Facts is busy right now; wait a minute and try again.');
    }
    if (answer.status >= 500) {
      throw new Error('Open Food Facts is having problems right now; try again later.');
    }
    if (answer.status < 200 || answer.status >= 300) {
      throw new Error(GENERIC_FAILURE);
    }
    let body: unknown;
    try {
      body = JSON.parse(answer.body);
    } catch {
      throw new Error(GENERIC_FAILURE);
    }
    return isRecord(body) && isRecord(body.product) ? toProduct(barcode, body.product) : null;
  }

  private async send(barcode: Barcode): Promise<Answer> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
    try {
      const response = await fetch(`${API_URL}${barcode.value}?fields=${FIELDS}`, {
        headers: { 'User-Agent': USER_AGENT },
        signal: controller.signal,
      });
      return { kind: 'answered', status: response.status, body: await response.text() };
    } catch {
      return controller.signal.aborted ? { kind: 'timedOut' } : { kind: 'unreachable' };
    } finally {
      clearTimeout(timer);
    }
  }
}

// A product without a name or without one of the four numbers cannot be valid, so it counts as not known.
function toProduct(barcode: Barcode, product: Record<string, unknown>): Product | null {
  const name = typeof product.product_name === 'string' ? product.product_name.trim() : '';
  const nutriments = isRecord(product.nutriments) ? product.nutriments : {};
  const calories = amountOf(nutriments['energy-kcal_100g']);
  const protein = amountOf(nutriments.proteins_100g);
  const carbs = amountOf(nutriments.carbohydrates_100g);
  const fat = amountOf(nutriments.fat_100g);
  if (name === '' || calories === null || protein === null || carbs === null || fat === null) {
    return null;
  }
  const micros: MicronutrientAmounts = {};
  for (const key of MICRONUTRIENT_KEYS) {
    const { field, factor } = MICRONUTRIENT_SOURCES[key];
    const value = amountOf(nutriments[field]);
    micros[key] = value === null ? null : clean(value * factor);
  }
  const unit = isVolume(product.serving_quantity_unit) || isVolume(product.product_quantity_unit)
    ? Unit.MILLILITRE
    : Unit.GRAM;
  return new Product(
    barcode,
    name,
    new Nutrition(Math.round(calories), protein, carbs, fat, new Micronutrients(micros)),
    unit,
    servingSizeIn(unit, product.serving_quantity, product.serving_quantity_unit),
  );
}

function servingSizeIn(unit: Unit, quantity: unknown, quantityUnit: unknown): number | null {
  const amount = amountOf(quantity);
  const given = quantityUnitOf(quantityUnit ?? 'g');
  if (amount === null || amount === 0 || given === null || given.unit !== unit) {
    return null;
  }
  return clean(amount * given.factor);
}

function isVolume(quantityUnit: unknown): boolean {
  return quantityUnitOf(quantityUnit)?.unit === Unit.MILLILITRE;
}

function quantityUnitOf(quantityUnit: unknown): { unit: Unit; factor: number } | null {
  if (typeof quantityUnit !== 'string') {
    return null;
  }
  return QUANTITY_UNITS.get(quantityUnit.trim().toLowerCase()) ?? null;
}

function amountOf(value: unknown): number | null {
  const amount = typeof value === 'string' && value.trim() !== '' ? Number(value) : value;
  return typeof amount === 'number' && Number.isFinite(amount) && amount >= 0 ? amount : null;
}

function clean(value: number): number {
  return Math.round(value * 1e6) / 1e6;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}
