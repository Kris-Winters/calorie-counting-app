import { WeightEntry } from '@/domain/weight-entry/WeightEntry';
import type { WeightEntryRepository } from '@/domain/weight-entry/WeightEntryRepository';

import { withDatabase } from './database';

type WeightEntryRow = { day: string; weight: number };

export class LocalWeightEntryRepository implements WeightEntryRepository {
  async save(entry: WeightEntry): Promise<void> {
    await withDatabase((db) =>
      db.runAsync(
        'INSERT INTO WEIGHT_ENTRY (day, weight) VALUES (?, ?) ON CONFLICT (day) DO UPDATE SET weight = excluded.weight',
        [toDayText(entry.day), entry.weight],
      ),
    );
  }

  async findByDay(day: Date): Promise<WeightEntry | null> {
    const row = await withDatabase((db) =>
      db.getFirstAsync<WeightEntryRow>('SELECT day, weight FROM WEIGHT_ENTRY WHERE day = ?', [toDayText(day)]),
    );
    return row === null ? null : toWeightEntry(row);
  }

  async findAll(): Promise<readonly WeightEntry[]> {
    const rows = await withDatabase((db) =>
      db.getAllAsync<WeightEntryRow>('SELECT day, weight FROM WEIGHT_ENTRY ORDER BY day'),
    );
    return rows.map(toWeightEntry);
  }
}

function toWeightEntry(row: WeightEntryRow): WeightEntry {
  return WeightEntry.restore(fromDayText(row.day), row.weight);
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
