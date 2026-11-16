import { WeightEntry } from '@/domain/weight-entry/WeightEntry';
import type { WeightEntryRepository } from '@/domain/weight-entry/WeightEntryRepository';
import { WeightTrend } from '@/domain/weight-entry/WeightTrend';

export class WeightService {
  private readonly repository: WeightEntryRepository;

  constructor(repository: WeightEntryRepository) {
    this.repository = repository;
  }

  async logWeight(weight: number): Promise<void> {
    const today = new Date();
    const entry = await this.repository.findByDay(today);
    if (entry !== null) {
      entry.changeWeight(weight, today);
      await this.repository.save(entry);
    } else {
      await this.repository.save(WeightEntry.log(weight, today));
    }
  }

  async weightTrend(): Promise<WeightTrend> {
    return new WeightTrend(await this.repository.findAll());
  }
}
