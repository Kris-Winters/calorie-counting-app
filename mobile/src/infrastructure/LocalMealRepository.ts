import { openDatabaseAsync, type SQLiteBindValue, type SQLiteDatabase } from 'expo-sqlite';

import { Meal } from '@/domain/Meal';
import { MealId } from '@/domain/MealId';
import { MealItem } from '@/domain/MealItem';
import { MealItemId } from '@/domain/MealItemId';
import type { MealRepository } from '@/domain/MealRepository';
import { Nutrition } from '@/domain/Nutrition';

const DATABASE_NAME = 'meals.db';

const CREATE_TABLES = `
  PRAGMA foreign_keys = ON;
  CREATE TABLE IF NOT EXISTS MEAL (
    id TEXT PRIMARY KEY NOT NULL,
    eaten_at TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS MEAL_ITEM (
    id TEXT PRIMARY KEY NOT NULL,
    meal_id TEXT NOT NULL REFERENCES MEAL (id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    calories INTEGER NOT NULL,
    protein REAL NOT NULL,
    carbs REAL NOT NULL,
    fat REAL NOT NULL
  );
`;

const SELECT_MEALS_WITH_ITEMS = `
  SELECT MEAL.id AS meal_id, MEAL.eaten_at, MEAL_ITEM.id AS item_id,
         MEAL_ITEM.name, MEAL_ITEM.calories, MEAL_ITEM.protein, MEAL_ITEM.carbs, MEAL_ITEM.fat
  FROM MEAL
  JOIN MEAL_ITEM ON MEAL_ITEM.meal_id = MEAL.id
`;

type MealItemRow = {
  meal_id: string;
  eaten_at: string;
  item_id: string;
  name: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
};

export class LocalMealRepository implements MealRepository {
  private database: Promise<SQLiteDatabase> | null = null;
  private queue: Promise<unknown> = Promise.resolve();

  async save(meal: Meal): Promise<void> {
    await this.serialize((db) =>
      db.withTransactionAsync(async () => {
        await db.runAsync(
          'INSERT INTO MEAL (id, eaten_at) VALUES (?, ?) ON CONFLICT (id) DO UPDATE SET eaten_at = excluded.eaten_at',
          [meal.id.value, meal.eatenAt.toISOString()],
        );
        await db.runAsync('DELETE FROM MEAL_ITEM WHERE meal_id = ?', [meal.id.value]);
        for (const item of meal.items) {
          await db.runAsync(
            'INSERT INTO MEAL_ITEM (id, meal_id, name, calories, protein, carbs, fat) VALUES (?, ?, ?, ?, ?, ?, ?)',
            [
              item.id.value,
              meal.id.value,
              item.name,
              item.nutrition.calories,
              item.nutrition.protein,
              item.nutrition.carbs,
              item.nutrition.fat,
            ],
          );
        }
      }),
    );
  }

  async findById(id: MealId): Promise<Meal | null> {
    const meals = await this.findWhere('MEAL.id = ?', [id.value]);
    return meals[0] ?? null;
  }

  async findByDay(day: Date): Promise<readonly Meal[]> {
    const start = new Date(day.getFullYear(), day.getMonth(), day.getDate());
    const end = new Date(day.getFullYear(), day.getMonth(), day.getDate() + 1);
    return this.findWhere('MEAL.eaten_at >= ? AND MEAL.eaten_at < ?', [
      start.toISOString(),
      end.toISOString(),
    ]);
  }

  async delete(id: MealId): Promise<void> {
    await this.serialize((db) => db.runAsync('DELETE FROM MEAL WHERE id = ?', [id.value]));
  }

  private async findWhere(condition: string, params: SQLiteBindValue[]): Promise<Meal[]> {
    const rows = await this.serialize((db) =>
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
              new Nutrition(row.calories, row.protein, row.carbs, row.fat),
            ),
        ),
      ),
    );
  }

  // One database call at a time, so no other query slips into an open transaction.
  private serialize<T>(task: (db: SQLiteDatabase) => Promise<T>): Promise<T> {
    const result = this.queue.then(async () => task(await this.open()));
    this.queue = result.catch(() => undefined);
    return result;
  }

  private open(): Promise<SQLiteDatabase> {
    if (this.database === null) {
      this.database = openDatabaseAsync(DATABASE_NAME)
        .then(async (db) => {
          await db.execAsync(CREATE_TABLES);
          return db;
        })
        .catch((error: unknown) => {
          this.database = null;
          throw error;
        });
    }
    return this.database;
  }
}
