import { Barcode } from '@/domain/product/Barcode';
import { Product } from '@/domain/product/Product';
import type { ProductRepository } from '@/domain/product/ProductRepository';
import type { Unit } from '@/domain/product/Unit';
import { Nutrition } from '@/domain/shared/Nutrition';

import { withDatabase } from './database';
import { MICRONUTRIENT_COLUMNS, microsFromRow, microValues } from './micronutrient-columns';

const COLUMNS = [
  'barcode',
  'name',
  'unit',
  'serving_size',
  'calories',
  'protein',
  'carbs',
  'fat',
  ...MICRONUTRIENT_COLUMNS,
];

const SAVE_PRODUCT = `INSERT INTO PRODUCT (${COLUMNS.join(', ')})
  VALUES (${COLUMNS.map(() => '?').join(', ')})
  ON CONFLICT (barcode) DO UPDATE SET
  ${COLUMNS.filter((column) => column !== 'barcode')
    .map((column) => `${column} = excluded.${column}`)
    .join(', ')}`;

type ProductRow = Record<string, unknown> & {
  barcode: string;
  name: string;
  unit: string;
  serving_size: number | null;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
};

export class LocalProductRepository implements ProductRepository {
  async save(product: Product): Promise<void> {
    const { calories, protein, carbs, fat, micros } = product.per100;
    await withDatabase((db) =>
      db.runAsync(SAVE_PRODUCT, [
        product.barcode.value,
        product.name,
        product.unit,
        product.servingSize,
        calories,
        protein,
        carbs,
        fat,
        ...microValues(micros),
      ]),
    );
  }

  async findByBarcode(barcode: Barcode): Promise<Product | null> {
    const row = await withDatabase((db) =>
      db.getFirstAsync<ProductRow>(`SELECT ${COLUMNS.join(', ')} FROM PRODUCT WHERE barcode = ?`, [
        barcode.value,
      ]),
    );
    if (row === null) {
      return null;
    }
    return new Product(
      new Barcode(row.barcode),
      row.name,
      new Nutrition(row.calories, row.protein, row.carbs, row.fat, microsFromRow(row)),
      row.unit as Unit,
      row.serving_size,
    );
  }
}
