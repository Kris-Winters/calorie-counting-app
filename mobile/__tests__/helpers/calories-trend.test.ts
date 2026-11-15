import { DaySummary } from '@/domain/shared/DaySummary';
import { Nutrition } from '@/domain/shared/Nutrition';
import {
  availableRanges,
  defaultRange,
  monotonePath,
  nearestPick,
  pickBubble,
  rangeLabel,
  shortDay,
  spokenTrend,
  stepPick,
  trendBurgerLine,
  trendCaption,
  trendChart,
  trendDays,
  trendSummary,
  trendWindow,
} from '@/helpers/calories-trend';

const saturday = new Date(2026, 10, 14);
const kcal = (calories: number) => new Nutrition(calories, 0, 0, 0);
const nothing = new Nutrition(0, 0, 0, 0);
const nov = (date: number) => new Date(2026, 10, date);
const oct = (date: number) => new Date(2026, 9, date);

const smallBox = { width: 240, left: 0, right: 200, top: 0, bottom: 100 };
const phoneBox = { width: 282, left: 7, right: 242, top: 22, bottom: 178 };
const weekBox = { width: 282, left: 22, right: 242, top: 22, bottom: 178 };

const goalWentDown = [
  new DaySummary(nov(12), kcal(2000), kcal(2200)),
  new DaySummary(nov(13), kcal(2100), kcal(2000)),
  new DaySummary(nov(14), nothing, kcal(2000)),
];

const dayWithoutGoal = [
  new DaySummary(nov(12), kcal(2000), kcal(2200)),
  new DaySummary(nov(13), kcal(2100), null),
  new DaySummary(nov(14), nothing, kcal(2200)),
];

const firstWeek = [
  new DaySummary(nov(9), kcal(2310), kcal(2400)),
  new DaySummary(nov(10), kcal(1960), kcal(2400)),
  new DaySummary(nov(11), kcal(2270), kcal(2400)),
  new DaySummary(nov(12), kcal(2690), kcal(2400)),
  new DaySummary(nov(13), kcal(2140), kcal(2200)),
  new DaySummary(nov(14), kcal(1730), kcal(2200)),
];

const fullWeekWithGoal = [
  new DaySummary(nov(7), kcal(2100), kcal(2200)),
  new DaySummary(nov(8), kcal(2300), kcal(2200)),
  new DaySummary(nov(9), kcal(2000), kcal(2200)),
  new DaySummary(nov(10), kcal(2150), kcal(2200)),
  new DaySummary(nov(11), kcal(2250), kcal(2200)),
  new DaySummary(nov(12), kcal(1900), kcal(2200)),
  new DaySummary(nov(13), kcal(2050), kcal(2200)),
];

const fullWeekWithoutGoal = [
  new DaySummary(nov(7), kcal(2100), null),
  new DaySummary(nov(8), kcal(2300), null),
  new DaySummary(nov(9), kcal(2000), null),
  new DaySummary(nov(10), kcal(2150), null),
  new DaySummary(nov(11), kcal(2250), null),
  new DaySummary(nov(12), kcal(1900), null),
  new DaySummary(nov(13), kcal(2050), null),
];

const halfAWeek = [
  new DaySummary(nov(7), kcal(2100), null),
  new DaySummary(nov(8), kcal(2300), null),
  new DaySummary(nov(10), kcal(2150), null),
  new DaySummary(nov(12), kcal(1900), null),
];

const aQuietWeek = [new DaySummary(nov(7), kcal(2100), null), new DaySummary(nov(9), kcal(2000), null)];

const stats = [
  new DaySummary(nov(9), kcal(2000), kcal(2200)),
  new DaySummary(nov(10), nothing, kcal(2200)),
  new DaySummary(nov(11), kcal(2300), kcal(2200)),
  new DaySummary(nov(12), kcal(1800), null),
  new DaySummary(nov(14), kcal(3000), kcal(2200)),
];

describe('trendWindow', () => {
  it('loads six days before the first day of the month so its 7-day average is complete', () => {
    const window = trendWindow(saturday, '1M');

    expect(window).toEqual({ from: oct(10), to: nov(14) });
  });

  it('loads six days before the first day of the week', () => {
    const window = trendWindow(saturday, '1W');

    expect(window).toEqual({ from: nov(2), to: nov(14) });
  });
});

describe('trendDays', () => {
  it('averages the logged days among a day and the six before it', () => {
    const summaries = [new DaySummary(nov(7), kcal(2000), null), new DaySummary(nov(8), kcal(2400), null)];

    const days = trendDays(summaries, saturday, '1W');

    expect(days[0].average).toBe(2200);
  });

  it('has no 7-day average when none of the seven days is logged', () => {
    const summaries = [new DaySummary(nov(1), kcal(2000), null), new DaySummary(nov(12), kcal(2100), null)];

    const days = trendDays(summaries, saturday, '1W');

    expect(days[0].average).toBeNull();
  });

  it('leaves today out of the 7-day average', () => {
    const days = trendDays(firstWeek, saturday, '1W');

    expect(days[5].average).toBeNull();
  });

  it('starts at the first logged day when there is less than the range', () => {
    const days = trendDays(firstWeek, saturday, '1W');

    expect(days[0].day).toEqual(nov(9));
  });

  it('marks a day over its goal when its kcal are above the goal', () => {
    const days = trendDays(firstWeek, saturday, '1W');

    expect(days[3].status).toBe('over');
  });

  it('counts a day at its goal as within', () => {
    const summaries = [new DaySummary(nov(13), kcal(2200), kcal(2200))];

    const days = trendDays(summaries, saturday, '1W');

    expect(days[0].status).toBe('within');
  });
});

describe('trendSummary', () => {
  it('averages the logged days before today', () => {
    const summary = trendSummary(trendDays(stats, saturday, '1W'));

    expect(summary.average).toBeCloseTo(2033.33);
  });

  it('counts the logged days out of the days before today', () => {
    const summary = trendSummary(trendDays(stats, saturday, '1W'));

    expect([summary.logged, summary.counted]).toEqual([3, 5]);
  });

  it('finds the highest day and leaves today out', () => {
    const summary = trendSummary(trendDays(stats, saturday, '1W'));

    expect(summary.highest).toEqual({ day: nov(11), kcal: 2300 });
  });

  it('finds the lowest day', () => {
    const summary = trendSummary(trendDays(stats, saturday, '1W'));

    expect(summary.lowest).toEqual({ day: nov(12), kcal: 1800 });
  });

  it('gives the days it covers, up to yesterday', () => {
    const summary = trendSummary(trendDays(stats, saturday, '1W'));

    expect([summary.from, summary.to]).toEqual([nov(9), nov(13)]);
  });

  it('averages how far the days with a goal were from it', () => {
    const summary = trendSummary(trendDays(stats, saturday, '1W'));

    expect(summary.againstGoal).toEqual({ kcal: 50, side: 'under' });
  });

  it('says the days were over their goal on average', () => {
    const summaries = [new DaySummary(nov(12), kcal(2300), kcal(2200)), new DaySummary(nov(13), kcal(2300), kcal(2200))];

    const summary = trendSummary(trendDays(summaries, saturday, '1W'));

    expect(summary.againstGoal).toEqual({ kcal: 100, side: 'over' });
  });

  it('has nothing against the goal when no logged day had a goal', () => {
    const summary = trendSummary(trendDays(fullWeekWithoutGoal, saturday, '1W'));

    expect(summary.againstGoal).toBeNull();
  });
});

describe('availableRanges', () => {
  it('offers only a week while there is less than a week of data', () => {
    const ranges = availableRanges(firstWeek, saturday);

    expect(ranges).toEqual(['1W']);
  });

  it('offers a month once a logged day is older than a week', () => {
    const ranges = availableRanges([new DaySummary(nov(1), kcal(2000), null)], saturday);

    expect(ranges).toEqual(['1W', '1M']);
  });

  it('greys out a longer range that adds no logged day', () => {
    const summaries = [new DaySummary(new Date(2026, 5, 20), kcal(2000), null), new DaySummary(nov(1), kcal(2000), null)];

    const ranges = availableRanges(summaries, saturday);

    expect(ranges).toEqual(['1W', '1M', '6M']);
  });
});

describe('defaultRange', () => {
  it('opens on a month when a month can be picked', () => {
    expect(defaultRange(['1W', '1M', '3M'])).toBe('1M');
  });

  it('opens on a week when a month cannot be picked', () => {
    expect(defaultRange(['1W'])).toBe('1W');
  });
});

describe('rangeLabel', () => {
  it('names both months when the range crosses a month', () => {
    expect(rangeLabel(oct(16), nov(13), saturday)).toBe('16 Oct – 13 Nov');
  });

  it('names the month once when the range stays in it', () => {
    expect(rangeLabel(nov(9), nov(13), saturday)).toBe('9 – 13 Nov');
  });

  it('names one day when the range is one day', () => {
    expect(rangeLabel(nov(13), nov(13), saturday)).toBe('13 Nov');
  });

  it('adds the year of a day in another year', () => {
    const today = new Date(2026, 0, 14);

    expect(rangeLabel(new Date(2025, 11, 16), new Date(2026, 0, 13), today)).toBe('16 Dec 2025 – 13 Jan');
  });
});

describe('shortDay', () => {
  it('names a day with its short weekday', () => {
    expect(shortDay(oct(31), saturday)).toBe('Sat 31 Oct');
  });

  it('adds the year of a day in another year', () => {
    expect(shortDay(new Date(2025, 11, 31), saturday)).toBe('Wed 31 Dec 2025');
  });
});

describe('trendCaption', () => {
  it('says the average covers the last 30 days', () => {
    const days = trendDays([new DaySummary(oct(1), kcal(2000), null)], saturday, '1M');

    expect(trendCaption(days, '1M')).toBe('A day, last 30 days');
  });

  it('says the average covers the first days while there are fewer', () => {
    const days = trendDays(firstWeek, saturday, '1M');

    expect(trendCaption(days, '1M')).toBe('A day, first 5 days');
  });
});

describe('trendBurgerLine', () => {
  it('cheers a start in the first days', () => {
    const days = trendDays(firstWeek, saturday, '1W');

    expect(trendBurgerLine(days, '1W')).toBe('Six days in. Nice start!');
  });

  it('invites a first meal when nothing is logged', () => {
    const days = trendDays([], saturday, '1W');

    expect(trendBurgerLine(days, '1W')).toBe('One meal is all it takes to start!');
  });

  it('promises the trend tomorrow when only today is logged', () => {
    const days = trendDays([new DaySummary(nov(14), kcal(800), null)], saturday, '1W');

    expect(trendBurgerLine(days, '1W')).toBe("Today's in. Your trend starts tomorrow.");
  });

  it('praises a steady week with a goal', () => {
    const days = trendDays(fullWeekWithGoal, saturday, '1W');

    expect(trendBurgerLine(days, '1W')).toBe('A steady week. Keep it rolling!');
  });

  it('praises every day logged without a goal', () => {
    const days = trendDays(fullWeekWithoutGoal, saturday, '1W');

    expect(trendBurgerLine(days, '1W')).toBe('Every day logged. Nice!');
  });

  it('encourages when half of the days are logged', () => {
    const days = trendDays(halfAWeek, saturday, '1W');

    expect(trendBurgerLine(days, '1W')).toBe('Most days logged. Keep going!');
  });

  it('encourages when few days are logged', () => {
    const days = trendDays(aQuietWeek, saturday, '1W');

    expect(trendBurgerLine(days, '1W')).toBe('Every day you log sharpens the line.');
  });
});

describe('trendChart', () => {
  it('puts a dot on each logged day before today', () => {
    const chart = trendChart(trendDays(goalWentDown, saturday, '1W'), '1W', smallBox);

    expect(chart.dots).toEqual([
      { index: 0, x: 0, y: 50, status: 'within' },
      { index: 1, x: 100, y: 30, status: 'over' },
    ]);
  });

  it('puts today on the baseline while nothing is logged today', () => {
    const chart = trendChart(trendDays(goalWentDown, saturday, '1W'), '1W', smallBox);

    expect(chart.today).toEqual({ x: 200, y: 100 });
  });

  it('steps the goal line halfway between the days where the goal changed', () => {
    const chart = trendChart(trendDays(goalWentDown, saturday, '1W'), '1W', smallBox);

    expect(chart.goals).toEqual(['M0.0,10.0 H50.0 V50.0 H200.0']);
  });

  it('breaks the goal line where a day had no goal', () => {
    const chart = trendChart(trendDays(dayWithoutGoal, saturday, '1W'), '1W', smallBox);

    expect(chart.goals).toEqual(['M0.0,10.0 H50.0', 'M150.0,10.0 H200.0']);
  });

  it('gives each day with a goal a column above its goal for the hatch', () => {
    const chart = trendChart(trendDays(goalWentDown, saturday, '1W'), '1W', smallBox);

    expect(chart.hatch).toEqual([
      { x: -50, width: 100, y: 10 },
      { x: 50, width: 100, y: 50 },
      { x: 150, width: 100, y: 50 },
    ]);
  });

  it('puts an axis number on every step above the baseline', () => {
    const chart = trendChart(trendDays([new DaySummary(nov(13), kcal(2000), null)], saturday, '1W'), '1W', weekBox);

    expect(chart.ticks).toEqual([
      { y: 100, label: '2 000' },
      { y: 22, label: '2 250' },
    ]);
  });

  it('leaves out an axis number that the goal pill would cover', () => {
    const chart = trendChart(trendDays(dayWithoutGoal, saturday, '1W'), '1W', smallBox);

    expect(chart.ticks).toEqual([{ y: 50, label: '2 000' }]);
  });

  it("puts today's goal in the pill", () => {
    const chart = trendChart(trendDays(goalWentDown, saturday, '1W'), '1W', smallBox);

    expect(chart.goalPill).toEqual({ y: 50, label: '2 000' });
  });

  it('names each day of a week', () => {
    const chart = trendChart(trendDays(goalWentDown, saturday, '1W'), '1W', weekBox);

    expect(chart.labels).toEqual([
      { x: 22, text: 'Thu 12' },
      { x: 132, text: 'Fri 13' },
    ]);
  });

  it('names the Mondays of a month', () => {
    const days = trendDays([new DaySummary(oct(16), kcal(2000), null)], saturday, '1M');

    const chart = trendChart(days, '1M', phoneBox);

    expect(chart.labels).toEqual([
      { x: 31.3, text: '19 Oct' },
      { x: 88, text: '26 Oct' },
      { x: 144.8, text: '2 Nov' },
      { x: 201.5, text: '9 Nov' },
    ]);
  });

  it('names the months of three months', () => {
    const days = trendDays([new DaySummary(new Date(2026, 7, 16), kcal(2000), null)], saturday, '3M');

    const chart = trendChart(days, '3M', phoneBox);

    expect(chart.labels).toEqual([
      { x: 48.8, text: 'Sep' },
      { x: 127.1, text: 'Oct' },
      { x: 208.1, text: 'Nov' },
    ]);
  });

  it('breaks the 7-day average where seven days in a row have nothing logged', () => {
    const summaries = [new DaySummary(oct(16), kcal(2000), null), new DaySummary(nov(13), kcal(2100), null)];

    const chart = trendChart(trendDays(summaries, saturday, '1M'), '1M', phoneBox);

    expect(chart.lines).toHaveLength(2);
  });
});

describe('monotonePath', () => {
  it('draws a straight curve between two points', () => {
    const path = monotonePath([
      { x: 0, y: 50 },
      { x: 100, y: 40 },
    ]);

    expect(path).toBe('M0.0,50.0 C33.3,46.7 66.7,43.3 100.0,40.0');
  });

  it('keeps a peak flat so the line never overshoots it', () => {
    const path = monotonePath([
      { x: 0, y: 50 },
      { x: 100, y: 10 },
      { x: 200, y: 50 },
    ]);

    expect(path).toBe('M0.0,50.0 C33.3,36.7 66.7,10.0 100.0,10.0 C133.3,10.0 166.7,36.7 200.0,50.0');
  });
});

describe('nearestPick', () => {
  it('picks the logged day nearest to the tap', () => {
    const pickable = [
      { index: 0, x: 0, y: 50 },
      { index: 3, x: 100, y: 30 },
    ];

    expect(nearestPick(pickable, 60)).toBe(3);
  });

  it('picks nothing when no day is logged', () => {
    expect(nearestPick([], 60)).toBeNull();
  });
});

describe('stepPick', () => {
  const pickable = [
    { index: 0, x: 0, y: 50 },
    { index: 3, x: 100, y: 30 },
    { index: 5, x: 160, y: 40 },
  ];

  it('moves to the next logged day', () => {
    expect(stepPick(pickable, 3, 1)).toBe(5);
  });

  it('moves to the logged day before', () => {
    expect(stepPick(pickable, 3, -1)).toBe(0);
  });

  it('stays on the last day at the end', () => {
    expect(stepPick(pickable, 5, 1)).toBe(5);
  });

  it('starts on the latest logged day', () => {
    expect(stepPick(pickable, null, -1)).toBe(5);
  });
});

describe('pickBubble', () => {
  const bubble = { width: 172, height: 42, top: 4 };

  it('keeps the bubble inside the chart near its right edge', () => {
    expect(pickBubble({ x: 205.4, y: 55.3 }, 282, bubble)).toEqual({ left: 110, top: 4, lineFrom: 46 });
  });

  it('puts the bubble under a day that sits too high for it', () => {
    expect(pickBubble({ x: 141, y: 30 }, 282, bubble)).toEqual({ left: 55, top: 42, lineFrom: 30 });
  });
});

describe('spokenTrend', () => {
  it('reads out the days, the 7-day average, the goal and how the days went', () => {
    const spoken = spokenTrend(trendDays(firstWeek, saturday, '1W'));

    expect(spoken).toBe(
      '5 of 5 days logged, the 7-day average is 2 274 kcal, the goal is 2 200 kcal, 4 within the goal, 1 over.',
    );
  });
});
