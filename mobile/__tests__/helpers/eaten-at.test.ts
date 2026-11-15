import { eatenAtFor, logDayFrom, logParams, logTimeFrom } from '@/helpers/eaten-at';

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

describe('logParams', () => {
  it('passes only the day when the clock is not set', () => {
    const params = logParams(new Date(2026, 10, 14), null);

    expect(params).toEqual({ day: '2026-11-14' });
  });

  it('passes the time the clock was set to as milliseconds', () => {
    const time = new Date(1_763_200_000_000);

    const params = logParams(new Date(2026, 10, 14), time);

    expect(params).toEqual({ day: '2026-11-14', time: '1763200000000' });
  });
});

describe('logDayFrom', () => {
  it('reads the day from its key', () => {
    const day = logDayFrom('2026-11-14', new Date(2026, 10, 16));

    expect(day).toEqual(new Date(2026, 10, 14));
  });

  it('gives today for a day after today', () => {
    const day = logDayFrom('2026-11-20', new Date(2026, 10, 16));

    expect(day).toEqual(new Date(2026, 10, 16));
  });

  it('gives today when there is no key', () => {
    const day = logDayFrom(undefined, new Date(2026, 10, 16));

    expect(day).toEqual(new Date(2026, 10, 16));
  });
});

describe('logTimeFrom', () => {
  it('reads the time from its milliseconds', () => {
    const time = logTimeFrom('1763200000000');

    expect(time).toEqual(new Date(1_763_200_000_000));
  });

  it('gives no time for text that is not a number', () => {
    const time = logTimeFrom('soon');

    expect(time).toBeNull();
  });

  it('gives no time when there is none', () => {
    const time = logTimeFrom(undefined);

    expect(time).toBeNull();
  });
});
