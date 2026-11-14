import { formatCalories, formatLongDay, formatPortion } from '@/helpers/format';

describe('formatCalories', () => {
  it('puts a space between the thousands', () => {
    expect(formatCalories(1610)).toBe('1 610');
  });
});

describe('formatLongDay', () => {
  it('names the weekday and the date', () => {
    expect(formatLongDay(new Date(2026, 10, 12), new Date(2026, 10, 14))).toBe('Thursday 12 Nov');
  });

  it('adds the year to a day of another year', () => {
    expect(formatLongDay(new Date(2025, 11, 30), new Date(2026, 0, 2))).toBe('Tuesday 30 Dec 2025');
  });
});

describe('formatPortion', () => {
  it('writes half as a fraction', () => {
    expect(formatPortion(0.5)).toBe('½');
  });

  it('writes a quarter as a fraction', () => {
    expect(formatPortion(0.25)).toBe('¼');
  });

  it('writes three quarters as a fraction', () => {
    expect(formatPortion(0.75)).toBe('¾');
  });

  it('writes a whole portion as a number', () => {
    expect(formatPortion(1)).toBe('1');
  });

  it('writes one and a quarter with the fraction after the whole', () => {
    expect(formatPortion(1.25)).toBe('1¼');
  });

  it('writes one and a half with the fraction after the whole', () => {
    expect(formatPortion(1.5)).toBe('1½');
  });

  it('writes one and three quarters with the fraction after the whole', () => {
    expect(formatPortion(1.75)).toBe('1¾');
  });

  it('writes two portions as a number', () => {
    expect(formatPortion(2)).toBe('2');
  });

  it('writes two and a half with the fraction after the whole', () => {
    expect(formatPortion(2.5)).toBe('2½');
  });

  it('writes any other portion with one decimal', () => {
    expect(formatPortion(0.3)).toBe('0.3');
  });

  it('writes a portion above one with one decimal', () => {
    expect(formatPortion(1.2)).toBe('1.2');
  });

  it('writes a portion reached in steps of 0.1 without float noise', () => {
    expect(formatPortion(0.1 + 0.2)).toBe('0.3');
  });
});
