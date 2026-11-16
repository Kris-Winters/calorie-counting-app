import { ItemDraft } from '@/domain/shared/ItemDraft';
import { multiplyMicros } from '@/domain/shared/Micronutrients';
import { Nutrition } from '@/domain/shared/Nutrition';

import type { Barcode } from './Barcode';
import { Unit } from './Unit';

export class Product {
  readonly barcode: Barcode;
  private _name: string;
  private _per100: Nutrition;
  private _unit: Unit;
  private _servingSize: number | null;

  constructor(
    barcode: Barcode,
    name: string,
    per100: Nutrition,
    unit: Unit,
    servingSize: number | null,
  ) {
    this.barcode = barcode;
    this._name = Product.requireName(name);
    this._per100 = per100;
    this._unit = Product.requireUnit(unit);
    this._servingSize = Product.requireServingSize(servingSize);
  }

  get name(): string {
    return this._name;
  }

  get per100(): Nutrition {
    return this._per100;
  }

  get unit(): Unit {
    return this._unit;
  }

  get servingSize(): number | null {
    return this._servingSize;
  }

  change(name: string, per100: Nutrition, unit: Unit, servingSize: number | null): void {
    const checkedName = Product.requireName(name);
    const checkedUnit = Product.requireUnit(unit);
    const checkedServingSize = Product.requireServingSize(servingSize);
    this._name = checkedName;
    this._per100 = per100;
    this._unit = checkedUnit;
    this._servingSize = checkedServingSize;
  }

  draftFor(amount: number): ItemDraft {
    if (!Number.isFinite(amount) || amount <= 0) {
      throw new Error('An amount must be above 0.');
    }
    const factor = amount / 100;
    const grams = (value: number) => clean(value * factor);
    const { calories, protein, carbs, fat, micros } = this._per100;
    const symbol = this._unit === Unit.GRAM ? 'g' : 'ml';
    return new ItemDraft(
      `${this._name}, ${clean(amount)} ${symbol}`,
      new Nutrition(
        Math.round(calories * factor),
        grams(protein),
        grams(carbs),
        grams(fat),
        multiplyMicros(micros, factor),
      ),
    );
  }

  private static requireName(name: string): string {
    const trimmed = name.trim();
    if (trimmed === '') {
      throw new Error('A product needs a name.');
    }
    return trimmed;
  }

  private static requireUnit(unit: Unit): Unit {
    if (unit !== Unit.GRAM && unit !== Unit.MILLILITRE) {
      throw new Error('A product is measured in grams or millilitres.');
    }
    return unit;
  }

  private static requireServingSize(servingSize: number | null): number | null {
    if (servingSize !== null && (!Number.isFinite(servingSize) || servingSize <= 0)) {
      throw new Error('A serving size must be above 0.');
    }
    return servingSize;
  }
}

function clean(value: number): number {
  return Math.round(value * 1e6) / 1e6;
}
