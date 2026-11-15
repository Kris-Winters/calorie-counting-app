import { DaySummary } from '@/domain/shared/DaySummary';
import { Nutrition } from '@/domain/shared/Nutrition';
import { weekBudget, weekHighlights } from '@/helpers/week-recap';

const saturday = new Date(2026, 10, 14);
const nextMonday = new Date(2026, 10, 16);
const goal2400 = new Nutrition(2400, 150, 260, 75);
const goal2200 = new Nutrition(2200, 140, 200, 70);
const nothing = new Nutrition(0, 0, 0, 0);

const week = [
  new DaySummary(new Date(2026, 10, 9), new Nutrition(2310, 98, 250, 92), null),
  new DaySummary(new Date(2026, 10, 10), new Nutrition(1960, 92, 215, 78), null),
  new DaySummary(new Date(2026, 10, 11), new Nutrition(2270, 130, 245, 72), goal2400),
  new DaySummary(new Date(2026, 10, 12), new Nutrition(2690, 100, 321, 89), goal2400),
  new DaySummary(new Date(2026, 10, 13), new Nutrition(2140, 150, 210, 72), goal2200),
  new DaySummary(new Date(2026, 10, 14), new Nutrition(1730, 91, 208, 49), goal2200),
  new DaySummary(new Date(2026, 10, 15), nothing, goal2200),
];

const weekOver = [
  new DaySummary(new Date(2026, 10, 9), new Nutrition(2500, 100, 300, 80), goal2200),
  new DaySummary(new Date(2026, 10, 10), new Nutrition(2400, 100, 300, 80), goal2200),
  new DaySummary(new Date(2026, 10, 11), nothing, null),
  new DaySummary(new Date(2026, 10, 12), nothing, null),
  new DaySummary(new Date(2026, 10, 13), nothing, null),
  new DaySummary(new Date(2026, 10, 14), nothing, null),
  new DaySummary(new Date(2026, 10, 15), nothing, null),
];

const weekWithoutGoals = [
  new DaySummary(new Date(2026, 10, 9), new Nutrition(2000, 100, 250, 60), null),
  new DaySummary(new Date(2026, 10, 10), nothing, null),
  new DaySummary(new Date(2026, 10, 11), new Nutrition(2200, 100, 250, 70), null),
  new DaySummary(new Date(2026, 10, 12), new Nutrition(1900, 120, 250, 50), null),
  new DaySummary(new Date(2026, 10, 13), new Nutrition(2100, 100, 250, 60), null),
  new DaySummary(new Date(2026, 10, 14), new Nutrition(800, 40, 90, 30), null),
  new DaySummary(new Date(2026, 10, 15), nothing, null),
];

describe('weekBudget', () => {
  it('adds up the goals of the days that have one', () => {
    const budget = weekBudget(week, saturday);

    expect(budget?.budget).toBe(11400);
  });

  it('adds up what was eaten on the days that have a goal', () => {
    const budget = weekBudget(week, saturday);

    expect(budget?.eaten).toBe(8830);
  });

  it('says what is left while the week is still going', () => {
    const budget = weekBudget(week, saturday);

    expect(budget?.result).toEqual({ kind: 'left', kcal: 2570 });
  });

  it('says how far under the week ended once it is over', () => {
    const budget = weekBudget(week, nextMonday);

    expect(budget?.result).toEqual({ kind: 'under', kcal: 2570 });
  });

  it('says how far over the week went', () => {
    const budget = weekBudget(weekOver, nextMonday);

    expect(budget?.result).toEqual({ kind: 'over', kcal: 500 });
  });

  it('names the days with a goal that are still to come', () => {
    const budget = weekBudget(week, saturday);

    expect(budget?.daysLeft).toEqual({ count: 2, names: 'today and Sun' });
  });

  it('has no days left once the week is over', () => {
    const budget = weekBudget(week, nextMonday);

    expect(budget?.daysLeft).toBeNull();
  });

  it('spans the days that have a goal', () => {
    const budget = weekBudget(week, saturday);

    expect(budget?.range).toBe('Wed – Sun');
  });

  it('gives each day with a goal its share of the ring', () => {
    const budget = weekBudget(week, saturday);

    expect(budget?.pieces[0].share).toBeCloseTo(0.2105, 4);
  });

  it('fills a day by what was eaten against its goal', () => {
    const budget = weekBudget(week, saturday);

    expect(budget?.pieces[0].filled).toBeCloseTo(0.9458, 4);
  });

  it('fills a day over its goal to the end and marks it', () => {
    const budget = weekBudget(week, saturday);

    expect(budget?.pieces[1]).toMatchObject({ filled: 1, over: true });
  });

  it('is left out of a week without goals', () => {
    const budget = weekBudget(weekWithoutGoals, saturday);

    expect(budget).toBeNull();
  });
});

describe('weekHighlights', () => {
  it('counts the longest run of days with something logged', () => {
    const highlights = weekHighlights(weekWithoutGoals, saturday);

    expect(highlights.streak?.days).toBe(4);
  });

  it('marks each day of the run as logged, missed or still to come', () => {
    const highlights = weekHighlights(weekWithoutGoals, saturday);

    expect(highlights.streak?.dots).toEqual(['logged', 'missed', 'logged', 'logged', 'logged', 'logged', 'future']);
  });

  it('keeps today open until something is logged', () => {
    const highlights = weekHighlights(week, new Date(2026, 10, 15));

    expect(highlights.streak?.dots).toEqual(['logged', 'logged', 'logged', 'logged', 'logged', 'logged', 'future']);
  });

  it('shows no run before two days in a row', () => {
    const highlights = weekHighlights(weekWithoutGoals, new Date(2026, 10, 10));

    expect(highlights.streak).toBeNull();
  });

  it('picks the finished day closest to its goal without going over', () => {
    const highlights = weekHighlights(week, saturday);

    expect(highlights.closest).toEqual({ day: new Date(2026, 10, 13), eaten: 2140, goal: 2200 });
  });

  it('picks the finished day with the most protein', () => {
    const highlights = weekHighlights(week, saturday);

    expect(highlights.mostProtein).toEqual({ day: new Date(2026, 10, 13), protein: 150, goal: 140 });
  });

  it('never picks a day that went over its goal', () => {
    const highlights = weekHighlights(weekOver, nextMonday);

    expect(highlights.mostProtein).toBeNull();
  });

  it('leaves today out until it is finished', () => {
    const highlights = weekHighlights(weekWithoutGoals, new Date(2026, 10, 9));

    expect(highlights.mostProtein).toBeNull();
  });
});
