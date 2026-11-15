import type { SQLiteBindValue } from 'expo-sqlite';

import { ItemDraft } from '@/domain/shared/ItemDraft';
import { Nutrition } from '@/domain/shared/Nutrition';
import { SavedMeal } from '@/domain/saved-meal/SavedMeal';
import { SavedMealId } from '@/domain/saved-meal/SavedMealId';
import type { SavedMealRepository } from '@/domain/saved-meal/SavedMealRepository';

import { withDatabase } from './database';
import { MICRONUTRIENT_COLUMNS, microsFromRow, microValues } from './micronutrient-columns';

const NUMBER_COLUMNS = ['calories', 'protein', 'carbs', 'fat', ...MICRONUTRIENT_COLUMNS, 'portion'];

const SELECT_SAVED_MEALS_WITH_ITEMS = `
  SELECT SAVED_MEAL.id AS saved_meal_id, SAVED_MEAL.name AS saved_meal_name,
         SAVED_MEAL_ITEM.name AS item_name,
         ${NUMBER_COLUMNS.map((column) => `SAVED_MEAL_ITEM.${column}`).join(', ')}
  FROM SAVED_MEAL
  JOIN SAVED_MEAL_ITEM ON SAVED_MEAL_ITEM.saved_meal_id = SAVED_MEAL.id
`;

const INSERT_ITEM = `INSERT INTO SAVED_MEAL_ITEM (saved_meal_id, position, name, ${NUMBER_COLUMNS.join(', ')})
  VALUES (${['saved_meal_id', 'position', 'name', ...NUMBER_COLUMNS].map(() => '?').join(', ')})`;

type SavedMealItemRow = Record<string, unknown> & {
  saved_meal_id: string;
  saved_meal_name: string;
  item_name: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  portion: number;
};

export class LocalSavedMealRepository implements SavedMealRepository {
  async save(savedMeal: SavedMeal): Promise<void> {
    await withDatabase((db) =>
      db.withTransactionAsync(async () => {
        await db.runAsync(
          'INSERT INTO SAVED_MEAL (id, name) VALUES (?, ?) ON CONFLICT (id) DO UPDATE SET name = excluded.name',
          [savedMeal.id.value, savedMeal.name],
        );
        await db.runAsync('DELETE FROM SAVED_MEAL_ITEM WHERE saved_meal_id = ?', [
          savedMeal.id.value,
        ]);
        for (const [position, item] of savedMeal.items.entries()) {
          await db.runAsync(INSERT_ITEM, [
            savedMeal.id.value,
            position,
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

  async findById(id: SavedMealId): Promise<SavedMeal | null> {
    const savedMeals = await this.findWhere('WHERE SAVED_MEAL.id = ?', [id.value]);
    return savedMeals[0] ?? null;
  }

  async findAll(): Promise<readonly SavedMeal[]> {
    const savedMeals = await this.findWhere('', []);
    return savedMeals.sort((a, b) => a.name.localeCompare(b.name, undefined, { sensitivity: 'accent' }));
  }

  async delete(id: SavedMealId): Promise<void> {
    await withDatabase((db) => db.runAsync('DELETE FROM SAVED_MEAL WHERE id = ?', [id.value]));
  }

  private async findWhere(where: string, params: SQLiteBindValue[]): Promise<SavedMeal[]> {
    const rows = await withDatabase((db) =>
      db.getAllAsync<SavedMealItemRow>(
        `${SELECT_SAVED_MEALS_WITH_ITEMS} ${where} ORDER BY SAVED_MEAL.rowid, SAVED_MEAL_ITEM.position`,
        params,
      ),
    );
    const grouped = new Map<string, SavedMealItemRow[]>();
    for (const row of rows) {
      const savedMealRows = grouped.get(row.saved_meal_id) ?? [];
      savedMealRows.push(row);
      grouped.set(row.saved_meal_id, savedMealRows);
    }
    return [...grouped.values()].map((savedMealRows) =>
      SavedMeal.restore(
        new SavedMealId(savedMealRows[0].saved_meal_id),
        savedMealRows[0].saved_meal_name,
        savedMealRows.map(
          (row) =>
            new ItemDraft(
              row.item_name,
              new Nutrition(row.calories, row.protein, row.carbs, row.fat, microsFromRow(row)),
              row.portion,
            ),
        ),
      ),
    );
  }
}
