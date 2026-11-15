import type { SQLiteBindValue } from 'expo-sqlite';

import { Meal } from '@/domain/meal/Meal';
import { MealId } from '@/domain/meal/MealId';
import { MealItem } from '@/domain/meal/MealItem';
import { MealItemId } from '@/domain/meal/MealItemId';
import type { MealRepository } from '@/domain/meal/MealRepository';
import { Nutrition } from '@/domain/shared/Nutrition';

import { withDatabase } from './database';
import { MICRONUTRIENT_COLUMNS, microsFromRow, microValues } from './micronutrient-columns';

const ITEM_COLUMNS = ['name', 'calories', 'protein', 'carbs', 'fat', ...MICRONUTRIENT_COLUMNS, 'portion'];

const SELECT_MEALS_WITH_ITEMS = `
  SELECT MEAL.id AS meal_id, MEAL.eaten_at, MEAL_ITEM.id AS item_id,
         ${ITEM_COLUMNS.map((column) => `MEAL_ITEM.${column}`).join(', ')}
  FROM MEAL
  JOIN MEAL_ITEM ON MEAL_ITEM.meal_id = MEAL.id
`;

const INSERT_ITEM = `INSERT INTO MEAL_ITEM (id, meal_id, ${ITEM_COLUMNS.join(', ')})
  VALUES (${['id', 'meal_id', ...ITEM_COLUMNS].map(() => '?').join(', ')})`;

type MealItemRow = Record<string, unknown> & {
  meal_id: string;
  eaten_at: string;
  item_id: string;
  name: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  portion: number;
};

export class LocalMealRepository implements MealRepository {
  async save(meal: Meal): Promise<void> {
    await withDatabase((db) =>
      db.withTransactionAsync(async () => {
        await db.runAsync(
          'INSERT INTO MEAL (id, eaten_at) VALUES (?, ?) ON CONFLICT (id) DO UPDATE SET eaten_at = excluded.eaten_at',
          [meal.id.value, meal.eatenAt.toISOString()],
        );
        await db.runAsync('DELETE FROM MEAL_ITEM WHERE meal_id = ?', [meal.id.value]);
        for (const item of meal.items) {
          await db.runAsync(INSERT_ITEM, [
            item.id.value,
            meal.id.value,
            item.name,
            item.nutrition.calories,
            item.nutrition.protein,
            item.nutrition.carbs,
            item.nutrition.fat,
            ...microValues(item.nutrition.micros),
            item.portion,
          ]);
        }
      }),
    );
  }

  async findById(id: MealId): Promise<Meal | null> {
    const meals = await this.findWhere('MEAL.id = ?', [id.value]);
    return meals[0] ?? null;
  }

  async findByDay(day: Date): Promise<readonly Meal[]> {
    return this.findByDays(day, day);
  }

  async findByDays(from: Date, to: Date): Promise<readonly Meal[]> {
    const start = new Date(from.getFullYear(), from.getMonth(), from.getDate());
    const end = new Date(to.getFullYear(), to.getMonth(), to.getDate() + 1);
    return this.findWhere('MEAL.eaten_at >= ? AND MEAL.eaten_at < ?', [
      start.toISOString(),
      end.toISOString(),
    ]);
  }

  async delete(id: MealId): Promise<void> {
    await withDatabase((db) => db.runAsync('DELETE FROM MEAL WHERE id = ?', [id.value]));
  }

  private async findWhere(condition: string, params: SQLiteBindValue[]): Promise<Meal[]> {
    const rows = await withDatabase((db) =>
      db.getAllAsync<MealItemRow>(
        `${SELECT_MEALS_WITH_ITEMS} WHERE ${condition} ORDER BY MEAL.eaten_at, MEAL.rowid, MEAL_ITEM.rowid`,
        params,
      ),
    );
    const grouped = new Map<string, MealItemRow[]>();
    for (const row of rows) {
      const mealRows = grouped.get(row.meal_id) ?? [];
      mealRows.push(row);
      grouped.set(row.meal_id, mealRows);
    }
    return [...grouped.values()].map((mealRows) =>
      Meal.restore(
        new MealId(mealRows[0].meal_id),
        new Date(mealRows[0].eaten_at),
        mealRows.map(
          (row) =>
            new MealItem(
              new MealItemId(row.item_id),
              row.name,
              new Nutrition(row.calories, row.protein, row.carbs, row.fat, microsFromRow(row)),
              row.portion,
            ),
        ),
      ),
    );
  }
}
