import { CaffeineCurve } from '@/domain/meal/CaffeineCurve';
import { CaffeineDose } from '@/domain/meal/CaffeineDose';
import { Meal } from '@/domain/meal/Meal';
import { ItemDraft } from '@/domain/shared/ItemDraft';
import { Micronutrients } from '@/domain/shared/Micronutrients';
import { Nutrition } from '@/domain/shared/Nutrition';
import {
  bedtimeMoment,
  caffeineChart,
  caffeineLine,
  caffeineRows,
  caffeineScale,
  caffeineWindow,
  carriedOver,
  formatBedtime,
  formatMg,
  minutesOfDay,
} from '@/helpers/caffeine';

const saturday = new Date(2026, 10, 14);
const box = { left: 0, right: 240, top: 0, bottom: 100 };

describe('caffeineWindow', () => {
  it('shows the day from midnight to midnight without a bedtime', () => {
    const window = caffeineWindow(saturday, null);

    expect(window).toEqual({ from: new Date(2026, 10, 14, 0, 0), to: new Date(2026, 10, 15, 0, 0) });
  });

  it('shows the day from midnight to midnight with a bedtime in the evening', () => {
    const window = caffeineWindow(saturday, 1380);

    expect(window).toEqual({ from: new Date(2026, 10, 14, 0, 0), to: new Date(2026, 10, 15, 0, 0) });
  });

  it('runs on until an hour after a bedtime past midnight', () => {
    const window = caffeineWindow(saturday, 60);

    expect(window).toEqual({ from: new Date(2026, 10, 14, 0, 0), to: new Date(2026, 10, 15, 2, 0) });
  });
});

describe('bedtimeMoment', () => {
  it('is nothing without a bedtime', () => {
    const moment = bedtimeMoment(saturday, null, new Date(2026, 10, 14, 15, 10));

    expect(moment).toBeNull();
  });

  it('puts a bedtime in the evening on the day itself', () => {
    const moment = bedtimeMoment(saturday, 1380, new Date(2026, 10, 14, 15, 10));

    expect(moment).toEqual(new Date(2026, 10, 14, 23, 0));
  });

  it('keeps a bedtime in the evening on the day itself once it has passed', () => {
    const moment = bedtimeMoment(saturday, 1380, new Date(2026, 10, 14, 23, 30));

    expect(moment).toEqual(new Date(2026, 10, 14, 23, 0));
  });

  it('puts a bedtime past midnight in the night that follows the day', () => {
    const moment = bedtimeMoment(saturday, 60, new Date(2026, 10, 14, 15, 10));

    expect(moment).toEqual(new Date(2026, 10, 15, 1, 0));
  });

  it('puts a bedtime past midnight in the early morning while that is still to come', () => {
    const moment = bedtimeMoment(saturday, 60, new Date(2026, 10, 14, 0, 30));

    expect(moment).toEqual(new Date(2026, 10, 14, 1, 0));
  });
});

describe('caffeineLine', () => {
  it('draws a dose as a jump straight up', () => {
    const curve = new CaffeineCurve([new CaffeineDose(new Date(2026, 10, 14, 8, 5), 80)]);

    const line = caffeineLine(curve, new Date(2026, 10, 14, 8, 0), new Date(2026, 10, 14, 8, 10));

    expect(line.slice(0, 3)).toEqual([
      { at: new Date(2026, 10, 14, 8, 0).getTime(), level: 0 },
      { at: new Date(2026, 10, 14, 8, 5).getTime(), level: 0 },
      { at: new Date(2026, 10, 14, 8, 5).getTime(), level: 80 },
    ]);
  });

  it('has a point every 10 minutes and one at the end', () => {
    const curve = new CaffeineCurve([]);

    const line = caffeineLine(curve, new Date(2026, 10, 14, 8, 0), new Date(2026, 10, 14, 8, 25));

    expect(line).toEqual([
      { at: new Date(2026, 10, 14, 8, 0).getTime(), level: 0 },
      { at: new Date(2026, 10, 14, 8, 10).getTime(), level: 0 },
      { at: new Date(2026, 10, 14, 8, 20).getTime(), level: 0 },
      { at: new Date(2026, 10, 14, 8, 25).getTime(), level: 0 },
    ]);
  });
});

describe('caffeineScale', () => {
  it('fits the highest level of the day under a round number', () => {
    const curve = new CaffeineCurve([
      new CaffeineDose(new Date(2026, 10, 14, 8, 0), 95),
      new CaffeineDose(new Date(2026, 10, 14, 13, 0), 130),
    ]);

    const scale = caffeineScale(curve, new Date(2026, 10, 14), new Date(2026, 10, 15));

    expect(scale).toEqual({ max: 200, ticks: [50, 100, 150, 200] });
  });

  it('counts what is left from the day before when the day starts highest', () => {
    const curve = new CaffeineCurve([new CaffeineDose(new Date(2026, 10, 13, 23, 0), 300)]);

    const scale = caffeineScale(curve, new Date(2026, 10, 14), new Date(2026, 10, 15));

    expect(scale).toEqual({ max: 400, ticks: [100, 200, 300, 400] });
  });

  it('goes to 100 mg on a day without caffeine', () => {
    const curve = new CaffeineCurve([]);

    const scale = caffeineScale(curve, new Date(2026, 10, 14), new Date(2026, 10, 15));

    expect(scale).toEqual({ max: 100, ticks: [25, 50, 75, 100] });
  });
});

describe('carriedOver', () => {
  it('is what is left of the days before when the day starts', () => {
    const curve = new CaffeineCurve([new CaffeineDose(new Date(2026, 10, 13, 19, 0), 100)]);

    const left = carriedOver(curve, new Date(2026, 10, 14));

    expect(left).toBeCloseTo(50);
  });

  it('leaves out a dose taken at the start of the day', () => {
    const curve = new CaffeineCurve([new CaffeineDose(new Date(2026, 10, 14, 0, 0), 100)]);

    const left = carriedOver(curve, new Date(2026, 10, 14));

    expect(left).toBe(0);
  });
});

describe('caffeineRows', () => {
  it('lists the items with caffeine in the order they were eaten', () => {
    const lunch = Meal.log(new Date(2026, 10, 14, 12, 45), [
      new ItemDraft('Chicken wrap (1 large)', new Nutrition(530, 32, 52, 21)),
      new ItemDraft('Flat white (1 cup)', new Nutrition(120, 6.5, 9.5, 6.5, new Micronutrients({ caffeine: 130 }))),
    ]);
    const breakfast = Meal.log(new Date(2026, 10, 14, 8, 10), [
      new ItemDraft('Coffee (1 cup)', new Nutrition(2, 0, 0, 0, new Micronutrients({ caffeine: 95 }))),
    ]);

    const rows = caffeineRows([lunch, breakfast]);

    expect(rows).toEqual([
      { key: breakfast.items[0].id.value, at: new Date(2026, 10, 14, 8, 10), name: 'Coffee (1 cup)', portion: 1, amount: 95 },
      { key: lunch.items[1].id.value, at: new Date(2026, 10, 14, 12, 45), name: 'Flat white (1 cup)', portion: 1, amount: 130 },
    ]);
  });

  it('counts an item at its portion', () => {
    const meal = Meal.log(new Date(2026, 10, 14, 8, 10), [
      new ItemDraft('Coffee (1 cup)', new Nutrition(2, 0, 0, 0, new Micronutrients({ caffeine: 95 })), 2),
    ]);

    const rows = caffeineRows([meal]);

    expect(rows[0].amount).toBe(190);
  });

  it('leaves out an item with 0 mg of caffeine', () => {
    const meal = Meal.log(new Date(2026, 10, 14, 12, 0), [
      new ItemDraft('Apple (1 medium)', new Nutrition(95, 0.5, 25, 0.3, new Micronutrients({ caffeine: 0 }))),
    ]);

    const rows = caffeineRows([meal]);

    expect(rows).toEqual([]);
  });
});

describe('caffeineChart', () => {
  it('puts now on the curve, at its time of day', () => {
    const curve = new CaffeineCurve([new CaffeineDose(new Date(2026, 10, 14, 12, 0), 100)]);

    const chart = caffeineChart(curve, saturday, null, new Date(2026, 10, 14, 12, 0), box);

    expect(chart.now).toEqual({ x: 120, y: 0 });
  });

  it('puts the bedtime at the level the curve has by then', () => {
    const curve = new CaffeineCurve([new CaffeineDose(new Date(2026, 10, 14, 13, 0), 100)]);

    const chart = caffeineChart(curve, saturday, 1080, new Date(2026, 10, 14, 13, 0), box);

    expect(chart.bedtime).toEqual({ x: 180, y: 50 });
  });

  it('has no bedtime without one', () => {
    const curve = new CaffeineCurve([new CaffeineDose(new Date(2026, 10, 14, 13, 0), 100)]);

    const chart = caffeineChart(curve, saturday, null, new Date(2026, 10, 14, 13, 0), box);

    expect(chart.bedtime).toBeNull();
  });

  it('labels every third hour of the day', () => {
    const chart = caffeineChart(new CaffeineCurve([]), saturday, null, new Date(2026, 10, 14, 13, 0), box);

    expect(chart.hours.map((hour) => hour.label)).toEqual(['00', '03', '06', '09', '12', '15', '18', '21', '00']);
  });

  it('marks the hour label that is nearest to now', () => {
    const chart = caffeineChart(new CaffeineCurve([]), saturday, null, new Date(2026, 10, 14, 13, 0), box);

    expect(chart.hours[4]).toEqual({ x: 120, label: '12', current: true });
  });

  it('marks the next hour label once now is closer to it', () => {
    const chart = caffeineChart(new CaffeineCurve([]), saturday, null, new Date(2026, 10, 14, 20, 27), box);

    expect(chart.hours[7]).toEqual({ x: 210, label: '21', current: true });
  });

  it('draws the part before now and the part after it as two lines', () => {
    const chart = caffeineChart(new CaffeineCurve([]), saturday, null, new Date(2026, 10, 14, 0, 6), box);

    expect(chart.past).toBe('M0.0 100.0 L1.0 100.0');
  });

  it('is empty on a day without caffeine', () => {
    const chart = caffeineChart(new CaffeineCurve([]), saturday, null, new Date(2026, 10, 14, 13, 0), box);

    expect(chart.empty).toBe(true);
  });

  it('is not empty when caffeine is left from the day before', () => {
    const curve = new CaffeineCurve([new CaffeineDose(new Date(2026, 10, 13, 19, 0), 100)]);

    const chart = caffeineChart(curve, saturday, null, new Date(2026, 10, 14, 13, 0), box);

    expect(chart.empty).toBe(false);
  });
});

describe('formatBedtime', () => {
  it('writes the minutes after midnight as a time', () => {
    expect(formatBedtime(65)).toBe('01:05');
  });
});

describe('minutesOfDay', () => {
  it('gives the minutes after midnight of a time', () => {
    expect(minutesOfDay(new Date(2026, 10, 14, 23, 5))).toBe(1385);
  });
});

describe('formatMg', () => {
  it('rounds to a whole mg', () => {
    expect(formatMg(44.9)).toBe('45');
  });
});
