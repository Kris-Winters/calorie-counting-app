import { eatenAtFor } from '@/helpers/eaten-at';

describe('eatenAtFor', () => {
  it('logs at the time the clock was set to', () => {
    const day = new Date(2026, 10, 14);
    const time = new Date(2026, 10, 15, 8, 30);
    const now = new Date(2026, 10, 15, 13, 5);

    const eatenAt = eatenAtFor(day, time, now);

    expect(eatenAt).toEqual(new Date(2026, 10, 14, 8, 30));
  });

  it('logs now when the day is today and no time is set', () => {
    const day = new Date(2026, 10, 15);
    const now = new Date(2026, 10, 15, 13, 5, 42);

    const eatenAt = eatenAtFor(day, null, now);

    expect(eatenAt).toEqual(new Date(2026, 10, 15, 13, 5, 42));
  });

  it('logs at the current time on an earlier day when no time is set', () => {
    const day = new Date(2026, 10, 12);
    const now = new Date(2026, 10, 15, 13, 5, 42);

    const eatenAt = eatenAtFor(day, null, now);

    expect(eatenAt).toEqual(new Date(2026, 10, 12, 13, 5));
  });
});
