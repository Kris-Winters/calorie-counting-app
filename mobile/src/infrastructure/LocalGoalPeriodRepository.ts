import { GoalPeriod } from '@/domain/goal-period/GoalPeriod';
import type { GoalPeriodRepository } from '@/domain/goal-period/GoalPeriodRepository';
import { Nutrition } from '@/domain/shared/Nutrition';

import { withDatabase } from './database';

type GoalPeriodRow = {
  starts_on: string;
  calories: number | null;
  protein: number | null;
  carbs: number | null;
  fat: number | null;
};

export class LocalGoalPeriodRepository implements GoalPeriodRepository {
  async save(period: GoalPeriod): Promise<void> {
    const target = period.target;
    await withDatabase((db) =>
      db.runAsync(
        `INSERT INTO GOAL_PERIOD (starts_on, calories, protein, carbs, fat) VALUES (?, ?, ?, ?, ?)
         ON CONFLICT (starts_on) DO UPDATE SET calories = excluded.calories, protein = excluded.protein,
         carbs = excluded.carbs, fat = excluded.fat`,
        [
          toDayText(period.startsOn),
          target?.calories ?? null,
          target?.protein ?? null,
          target?.carbs ?? null,
          target?.fat ?? null,
        ],
      ),
    );
  }

  async findByDay(day: Date): Promise<GoalPeriod | null> {
    const row = await withDatabase((db) =>
      db.getFirstAsync<GoalPeriodRow>(
        'SELECT starts_on, calories, protein, carbs, fat FROM GOAL_PERIOD WHERE starts_on <= ? ORDER BY starts_on DESC LIMIT 1',
        [toDayText(day)],
      ),
    );
    return row === null ? null : toGoalPeriod(row);
  }

  async findAll(): Promise<readonly GoalPeriod[]> {
    const rows = await withDatabase((db) =>
      db.getAllAsync<GoalPeriodRow>(
        'SELECT starts_on, calories, protein, carbs, fat FROM GOAL_PERIOD ORDER BY starts_on',
      ),
    );
    return rows.map(toGoalPeriod);
  }
}

function toGoalPeriod(row: GoalPeriodRow): GoalPeriod {
  const { calories, protein, carbs, fat } = row;
  const target =
    calories === null || protein === null || carbs === null || fat === null
      ? null
      : new Nutrition(calories, protein, carbs, fat);
  return GoalPeriod.restore(fromDayText(row.starts_on), target);
}

function toDayText(day: Date): string {
  const month = String(day.getMonth() + 1).padStart(2, '0');
  const date = String(day.getDate()).padStart(2, '0');
  return `${day.getFullYear()}-${month}-${date}`;
}

function fromDayText(text: string): Date {
  const [year, month, date] = text.split('-').map(Number);
  return new Date(year, month - 1, date);
}
