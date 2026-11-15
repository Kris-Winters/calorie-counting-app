import { DaySummary } from '@/domain/shared/DaySummary';
import { Nutrition } from '@/domain/shared/Nutrition';
import {
  averageDay,
  burgerLine,
  chartBars,
  dayHeading,
  daysWithinGoal,
  goalRing,
  showsNoGoalNote,
  splitRange,
  weekSplit,
} from '@/helpers/dashboard';

const saturday = new Date(2026, 10, 14);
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

const weekWithoutGoals = [
  new DaySummary(new Date(2026, 10, 9), new Nutrition(2310, 98, 250, 92), null),
  new DaySummary(new Date(2026, 10, 10), new Nutrition(1960, 92, 215, 78), null),
  new DaySummary(new Date(2026, 10, 11), new Nutrition(2270, 130, 245, 72), null),
  new DaySummary(new Date(2026, 10, 12), new Nutrition(2690, 100, 321, 89), null),
  new DaySummary(new Date(2026, 10, 13), new Nutrition(2140, 150, 210, 72), null),
  new DaySummary(new Date(2026, 10, 14), new Nutrition(1730, 91, 208, 49), null),
  new DaySummary(new Date(2026, 10, 15), nothing, null),
];

const weekWithAGap = [
  new DaySummary(new Date(2026, 10, 9), new Nutrition(2000, 100, 250, 60), null),
  new DaySummary(new Date(2026, 10, 10), nothing, null),
  new DaySummary(new Date(2026, 10, 11), new Nutrition(2200, 100, 250, 70), null),
  new DaySummary(new Date(2026, 10, 12), new Nutrition(1900, 100, 250, 50), null),
  new DaySummary(new Date(2026, 10, 13), new Nutrition(2100, 100, 250, 60), null),
  new DaySummary(new Date(2026, 10, 14), new Nutrition(800, 40, 90, 30), null),
  new DaySummary(new Date(2026, 10, 15), nothing, null),
];

const monday = new Date(2026, 10, 16);
const newWeek = [
  new DaySummary(new Date(2026, 10, 16), nothing, goal2200),
  new DaySummary(new Date(2026, 10, 17), nothing, null),
  new DaySummary(new Date(2026, 10, 18), nothing, null),
  new DaySummary(new Date(2026, 10, 19), nothing, null),
  new DaySummary(new Date(2026, 10, 20), nothing, null),
  new DaySummary(new Date(2026, 10, 21), nothing, null),
  new DaySummary(new Date(2026, 10, 22), nothing, null),
];

const firstDayLogged = [
  new DaySummary(new Date(2026, 10, 16), new Nutrition(450, 30, 50, 12), null),
  new DaySummary(new Date(2026, 10, 17), nothing, null),
  new DaySummary(new Date(2026, 10, 18), nothing, null),
  new DaySummary(new Date(2026, 10, 19), nothing, null),
  new DaySummary(new Date(2026, 10, 20), nothing, null),
  new DaySummary(new Date(2026, 10, 21), nothing, null),
  new DaySummary(new Date(2026, 10, 22), nothing, null),
];

describe('burgerLine', () => {
  it('counts the days of this week that have something logged', () => {
    const line = burgerLine(week, saturday);

    expect(line).toBe('Six days logged!');
  });

  it('speaks of one day in the singular', () => {
    const line = burgerLine(firstDayLogged, monday);

    expect(line).toBe('One day logged!');
  });

  it('cheers a new week when nothing is logged yet', () => {
    const line = burgerLine(newWeek, monday);

    expect(line).toBe("New week, let's go!");
  });
});

describe('dayHeading', () => {
  it('names today and gives its weekday and date', () => {
    const heading = dayHeading(new Date(2026, 10, 14), saturday);

    expect(heading).toEqual({ name: 'Today', date: 'Saturday 14 Nov' });
  });

  it('names another day by its weekday', () => {
    const heading = dayHeading(new Date(2026, 10, 12), saturday);

    expect(heading).toEqual({ name: 'Thursday', date: '12 Nov' });
  });
});

describe('chartBars', () => {
  it('scales the kcal of a day against the highest kcal or goal of the week', () => {
    const bars = chartBars(week, saturday, 'kcal', 84);

    expect(bars[0]).toEqual({ kind: 'bar', value: 2310, height: 72.1, goalAt: null, hatch: 0, top: 72.1 });
  });

  it('puts the goal line at the goal and the value above that line', () => {
    const bars = chartBars(week, saturday, 'kcal', 84);

    expect(bars[5]).toEqual({ kind: 'bar', value: 1730, height: 54, goalAt: 68.7, hatch: 0, top: 70.7 });
  });

  it('hatches the part of a bar above the goal', () => {
    const bars = chartBars(week, saturday, 'kcal', 84);

    expect(bars[3]).toEqual({ kind: 'bar', value: 2690, height: 84, goalAt: 74.9, hatch: 9.1, top: 84 });
  });

  it('measures a macro against the goal for that macro', () => {
    const bars = chartBars(week, saturday, 'carbs', 84);

    expect(bars[3]).toEqual({ kind: 'bar', value: 321, height: 84, goalAt: 68, hatch: 16, top: 84 });
  });

  it('keeps at least 3 points of hatch on a bar just over its goal', () => {
    const justOver = [
      new DaySummary(new Date(2026, 10, 13), new Nutrition(3000, 150, 350, 100), null),
      new DaySummary(new Date(2026, 10, 14), new Nutrition(2410, 100, 250, 80), goal2400),
    ];

    const bars = chartBars(justOver, saturday, 'kcal', 100);

    expect(bars[1]).toEqual({ kind: 'bar', value: 2410, height: 83, goalAt: 80, hatch: 3, top: 83 });
  });

  it('draws no bar for a day that has not come yet', () => {
    const bars = chartBars(week, saturday, 'kcal', 84);

    expect(bars[6]).toEqual({ kind: 'none' });
  });

  it('draws no bar for a past day with nothing logged', () => {
    const bars = chartBars(weekWithAGap, saturday, 'kcal', 84);

    expect(bars[1]).toEqual({ kind: 'none' });
  });
});

describe('showsNoGoalNote', () => {
  it('marks a logged day without a goal when other days have one', () => {
    const shown = showsNoGoalNote(week, saturday, week[0]);

    expect(shown).toBe(true);
  });

  it('leaves the note out when no day of the week has a goal', () => {
    const shown = showsNoGoalNote(weekWithoutGoals, saturday, weekWithoutGoals[0]);

    expect(shown).toBe(false);
  });
});

describe('averageDay', () => {
  it('averages the kcal of the logged days before today', () => {
    const average = averageDay(week, saturday, 26);

    expect(average.kcal).toBe(2274);
  });

  it('names the days when every day from Monday up to yesterday is counted', () => {
    const average = averageDay(week, saturday, 26);

    expect(average.caption).toBe('Monday to Friday');
  });

  it('gives the number of days when a day before today has nothing logged', () => {
    const average = averageDay(weekWithAGap, saturday, 26);

    expect(average.caption).toBe('4 days logged');
  });

  it('puts the average line at the average against the highest day', () => {
    const average = averageDay(week, saturday, 26);

    expect(average.line).toBe(22);
  });

  it('draws today apart, because today is not over', () => {
    const average = averageDay(week, saturday, 26);

    expect(average.bars[5]).toEqual({ kind: 'today', height: 16.7 });
  });

  it('has nothing to average before the first full day', () => {
    const average = averageDay(firstDayLogged, monday, 26);

    expect(average).toEqual({
      kcal: null,
      caption: 'After the first full day',
      line: null,
      bars: [
        { kind: 'today', height: 26 },
        { kind: 'none', height: 3 },
        { kind: 'none', height: 3 },
        { kind: 'none', height: 3 },
        { kind: 'none', height: 3 },
        { kind: 'none', height: 3 },
        { kind: 'none', height: 3 },
      ],
    });
  });
});

describe('goalRing', () => {
  it('marks a day over its kcal goal', () => {
    const ring = goalRing(week[3], saturday);

    expect(ring).toBe('over');
  });

  it('marks a day at or under its kcal goal as within', () => {
    const ring = goalRing(week[4], saturday);

    expect(ring).toBe('within');
  });

  it('marks a logged day without a goal', () => {
    const ring = goalRing(week[0], saturday);

    expect(ring).toBe('noGoal');
  });

  it('leaves a day that has not come yet empty', () => {
    const ring = goalRing(week[6], saturday);

    expect(ring).toBe('none');
  });
});

describe('daysWithinGoal', () => {
  it('counts the logged days with a goal and those within it', () => {
    const days = daysWithinGoal(week, saturday);

    expect(days).toEqual({ within: 3, counted: 4, emptyLine: null });
  });

  it('says there is no goal when no day so far has one', () => {
    const days = daysWithinGoal(weekWithoutGoals, saturday);

    expect(days).toEqual({ within: 0, counted: 0, emptyLine: 'No goal yet' });
  });

  it('says there are no days yet when a goal is set but nothing is logged', () => {
    const days = daysWithinGoal(newWeek, monday);

    expect(days).toEqual({ within: 0, counted: 0, emptyLine: 'No days yet' });
  });
});

describe('weekSplit', () => {
  it('gives the share of the kcal from each macro over the week so far', () => {
    const split = weekSplit(week, saturday);

    expect(split).toEqual({ protein: 21, carbs: 46, fat: 33 });
  });

  it('gives nothing when nothing is logged', () => {
    const split = weekSplit(newWeek, monday);

    expect(split).toBeNull();
  });
});

describe('splitRange', () => {
  it('runs from Monday to today', () => {
    const range = splitRange(week, saturday);

    expect(range).toBe('Mon – Sat');
  });

  it('names only Monday on a Monday', () => {
    const range = splitRange(firstDayLogged, monday);

    expect(range).toBe('Mon');
  });
});
