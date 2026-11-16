import { WeightService } from '@/application/WeightService';
import type { WeightEntry } from '@/domain/weight-entry/WeightEntry';
import type { WeightEntryRepository } from '@/domain/weight-entry/WeightEntryRepository';

class InMemoryWeightEntryRepository implements WeightEntryRepository {
  private readonly entries = new Map<string, WeightEntry>();

  async save(entry: WeightEntry): Promise<void> {
    this.entries.set(entry.day.toDateString(), entry);
  }

  async findByDay(day: Date): Promise<WeightEntry | null> {
    return this.entries.get(day.toDateString()) ?? null;
  }

  async findAll(): Promise<readonly WeightEntry[]> {
    return [...this.entries.values()].sort((a, b) => a.day.getTime() - b.day.getTime());
  }
}

describe('WeightService', () => {
  it('logs the weight of today', async () => {
    const service = new WeightService(new InMemoryWeightEntryRepository());

    await service.logWeight(78.1);

    const trend = await service.weightTrend();
    expect(trend.trendOn(new Date())).toBe(78.1);
  });

  it('changes the weight of today when it is logged again', async () => {
    const service = new WeightService(new InMemoryWeightEntryRepository());
    await service.logWeight(78.4);

    await service.logWeight(78.1);

    const trend = await service.weightTrend();
    expect(trend.entries.map((entry) => entry.weight)).toEqual([78.1]);
  });

  it('keeps one decimal of a logged weight', async () => {
    const service = new WeightService(new InMemoryWeightEntryRepository());

    await service.logWeight(78.14);

    const trend = await service.weightTrend();
    expect(trend.entries.map((entry) => entry.weight)).toEqual([78.1]);
  });

  it('does not log a weight of 0', async () => {
    const service = new WeightService(new InMemoryWeightEntryRepository());

    await expect(service.logWeight(0)).rejects.toThrow('A weight is above 0 kg.');
  });

  it('gives no weights before one is logged', async () => {
    const service = new WeightService(new InMemoryWeightEntryRepository());

    const trend = await service.weightTrend();

    expect(trend.entries).toEqual([]);
  });
});
