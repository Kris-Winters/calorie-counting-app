import { GoalProposal } from '@/coaching/domain/shared/GoalProposal';
import { WeekCheck } from '@/coaching/domain/week-check/WeekCheck';
import type { WeekCheckRepository } from '@/coaching/domain/week-check/WeekCheckRepository';
import { WeekCheckStatus } from '@/coaching/domain/week-check/WeekCheckStatus';
import { withDatabase } from '@/infrastructure/database';

type WeekCheckRow = {
  week: string;
  status: string;
  expenditure: number | null;
  calories: number | null;
  protein: number | null;
  carbs: number | null;
  fat: number | null;
};

type HalfLoggedDayRow = { week: string; day: string };

const COLUMNS = 'week, status, expenditure, calories, protein, carbs, fat';

export class LocalWeekCheckRepository implements WeekCheckRepository {
  async save(check: WeekCheck): Promise<void> {
    const week = toDayText(check.week);
    const proposal = check.proposal;
    await withDatabase((db) =>
      db.withTransactionAsync(async () => {
        await db.runAsync(
          `INSERT INTO WEEK_CHECK (${COLUMNS}) VALUES (?, ?, ?, ?, ?, ?, ?)
           ON CONFLICT (week) DO UPDATE SET status = excluded.status, expenditure = excluded.expenditure,
           calories = excluded.calories, protein = excluded.protein, carbs = excluded.carbs, fat = excluded.fat`,
          [
            week,
            check.status,
            check.expenditure,
            proposal?.calories ?? null,
            proposal?.protein ?? null,
            proposal?.carbs ?? null,
            proposal?.fat ?? null,
          ],
        );
        await db.runAsync('DELETE FROM HALF_LOGGED_DAY WHERE week = ?', [week]);
        for (const day of check.halfLoggedDays) {
          await db.runAsync('INSERT INTO HALF_LOGGED_DAY (week, day) VALUES (?, ?)', [week, toDayText(day)]);
        }
      }),
    );
  }

  async findByWeek(week: Date): Promise<WeekCheck | null> {
    const checks = await this.load(`SELECT ${COLUMNS} FROM WEEK_CHECK WHERE week = ?`, [toDayText(week)]);
    return checks[0] ?? null;
  }

  async findByWeeks(from: Date, to: Date): Promise<readonly WeekCheck[]> {
    return this.load(`SELECT ${COLUMNS} FROM WEEK_CHECK WHERE week >= ? AND week <= ? ORDER BY week`, [
      toDayText(from),
      toDayText(to),
    ]);
  }

  async findLastMeasuredBefore(week: Date): Promise<WeekCheck | null> {
    const checks = await this.load(
      `SELECT ${COLUMNS} FROM WEEK_CHECK WHERE week < ? AND expenditure IS NOT NULL ORDER BY week DESC LIMIT 1`,
      [toDayText(week)],
    );
    return checks[0] ?? null;
  }

  private async load(query: string, params: string[]): Promise<WeekCheck[]> {
    return withDatabase(async (db) => {
      const rows = await db.getAllAsync<WeekCheckRow>(query, params);
      if (rows.length === 0) return [];
      const marks = rows.map(() => '?').join(', ');
      const days = await db.getAllAsync<HalfLoggedDayRow>(
        `SELECT week, day FROM HALF_LOGGED_DAY WHERE week IN (${marks}) ORDER BY day`,
        rows.map((row) => row.week),
      );
      return rows.map((row) =>
        WeekCheck.restore(
          fromDayText(row.week),
          days.filter((day) => day.week === row.week).map((day) => fromDayText(day.day)),
          row.expenditure,
          toProposal(row),
          toStatus(row.status),
        ),
      );
    });
  }
}

function toProposal(row: WeekCheckRow): GoalProposal | null {
  const { calories, protein, carbs, fat } = row;
  if (calories === null || protein === null || carbs === null || fat === null) return null;
  return new GoalProposal(calories, protein, carbs, fat);
}

function toStatus(text: string): WeekCheckStatus {
  return (Object.values(WeekCheckStatus) as string[]).includes(text)
    ? (text as WeekCheckStatus)
    : WeekCheckStatus.SETTLING_DAYS;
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
