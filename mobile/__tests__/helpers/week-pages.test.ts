import { mondayOfPage, sameWeekdayOnPage, WEEK_PAGES, weekPage } from '@/helpers/week-pages';

describe('week pages', () => {
  it('puts the current week on the last page', () => {
    const today = new Date(2026, 10, 18);

    expect(weekPage(new Date(2026, 10, 16), today)).toBe(WEEK_PAGES - 1);
  });

  it('puts last week one page before the current week', () => {
    const today = new Date(2026, 10, 18);

    expect(weekPage(new Date(2026, 10, 15), today)).toBe(WEEK_PAGES - 2);
  });

  it('puts a day older than the first page on the first page', () => {
    const today = new Date(2026, 10, 18);

    expect(weekPage(new Date(2016, 10, 18), today)).toBe(0);
  });

  it('gives the Monday of a page', () => {
    const today = new Date(2026, 10, 18);

    expect(mondayOfPage(WEEK_PAGES - 3, today)).toEqual(new Date(2026, 10, 2));
  });

  it('counts a week across the change to winter time as one page', () => {
    const today = new Date(2026, 9, 26);

    expect(weekPage(new Date(2026, 9, 19), today)).toBe(WEEK_PAGES - 2);
  });

  it('moves a day to the same weekday on another page', () => {
    const today = new Date(2026, 10, 18);

    expect(sameWeekdayOnPage(new Date(2026, 10, 17), WEEK_PAGES - 2, today)).toEqual(new Date(2026, 10, 10));
  });

  it('caps a moved day at today', () => {
    const today = new Date(2026, 10, 18);

    expect(sameWeekdayOnPage(new Date(2026, 10, 13), WEEK_PAGES - 1, today)).toEqual(new Date(2026, 10, 18));
  });
});
