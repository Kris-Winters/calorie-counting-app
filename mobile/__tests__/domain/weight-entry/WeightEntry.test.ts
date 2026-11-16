import { WeightEntry } from '@/domain/weight-entry/WeightEntry';

describe('WeightEntry', () => {
  it('belongs to the day it was logged on', () => {
    const entry = WeightEntry.log(78.1, new Date(2026, 10, 16, 8, 5));

    expect(entry.day).toEqual(new Date(2026, 10, 16));
  });

  it('keeps the weight in kg with one decimal', () => {
    const entry = WeightEntry.log(78.14, new Date(2026, 10, 16));

    expect(entry.weight).toBe(78.1);
  });

  it('needs a weight above 0', () => {
    const today = new Date(2026, 10, 16);

    expect(() => WeightEntry.log(0, today)).toThrow('A weight is above 0 kg.');
  });

  it('needs a weight that is still above 0 with one decimal', () => {
    const today = new Date(2026, 10, 16);

    expect(() => WeightEntry.log(0.04, today)).toThrow('A weight is above 0 kg.');
  });

  it('has no upper limit', () => {
    const entry = WeightEntry.log(412.5, new Date(2026, 10, 16));

    expect(entry.weight).toBe(412.5);
  });

  it('changes the weight of today', () => {
    const today = new Date(2026, 10, 16);
    const entry = WeightEntry.log(78.4, today);

    entry.changeWeight(78.1, new Date(2026, 10, 16, 21, 30));

    expect(entry.weight).toBe(78.1);
  });

  it('keeps a changed weight with one decimal', () => {
    const today = new Date(2026, 10, 16);
    const entry = WeightEntry.log(78.4, today);

    entry.changeWeight(77.96, today);

    expect(entry.weight).toBe(78);
  });

  it('only changes the weight of today', () => {
    const entry = WeightEntry.restore(new Date(2026, 10, 15), 78.4);

    expect(() => entry.changeWeight(78.1, new Date(2026, 10, 16))).toThrow('Only the weight of today can be changed.');
  });

  it('does not change to a weight of 0', () => {
    const today = new Date(2026, 10, 16);
    const entry = WeightEntry.log(78.4, today);

    expect(() => entry.changeWeight(0, today)).toThrow('A weight is above 0 kg.');
  });

  it('needs a valid day', () => {
    const day = new Date('not a day');

    expect(() => WeightEntry.log(78.1, day)).toThrow('The day of a weight is not a valid date.');
  });
});
