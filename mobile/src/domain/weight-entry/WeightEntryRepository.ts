import type { WeightEntry } from './WeightEntry';

export interface WeightEntryRepository {
  save(entry: WeightEntry): Promise<void>;
  findByDay(day: Date): Promise<WeightEntry | null>;
  findAll(): Promise<readonly WeightEntry[]>;
}
