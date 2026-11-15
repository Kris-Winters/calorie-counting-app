import { CaffeineCurve } from '@/domain/meal/CaffeineCurve';
import { CaffeineDose } from '@/domain/meal/CaffeineDose';
import { Meal } from '@/domain/meal/Meal';
import { ItemDraft } from '@/domain/shared/ItemDraft';
import { Micronutrients } from '@/domain/shared/Micronutrients';
import { Nutrition } from '@/domain/shared/Nutrition';

describe('CaffeineCurve', () => {
  it('makes one dose of a meal with known caffeine, at the time it was eaten', () => {
    const meal = Meal.log(new Date(2026, 10, 14, 8, 0), [
      new ItemDraft('Coffee (1 cup)', new Nutrition(2, 0, 0, 0, new Micronutrients({ caffeine: 95 }))),
      new ItemDraft('Cola (1 can)', new Nutrition(139, 0, 35, 0, new Micronutrients({ caffeine: 32 }))),
    ]);

    const curve = CaffeineCurve.fromMeals([meal]);

    expect(curve.doses).toEqual([new CaffeineDose(new Date(2026, 10, 14, 8, 0), 127)]);
  });

  it('counts the portion of an item in the dose', () => {
    const meal = Meal.log(new Date(2026, 10, 14, 8, 0), [
      new ItemDraft('Flat white (1 cup)', new Nutrition(120, 6, 9, 6, new Micronutrients({ caffeine: 130 })), 0.5),
    ]);

    const curve = CaffeineCurve.fromMeals([meal]);

    expect(curve.doses).toEqual([new CaffeineDose(new Date(2026, 10, 14, 8, 0), 65)]);
  });

  it('counts a meal without known caffeine as nothing', () => {
    const meal = Meal.log(new Date(2026, 10, 14, 19, 0), [
      new ItemDraft("Stew at my mum's", new Nutrition(520, 30, 40, 22)),
    ]);

    const curve = CaffeineCurve.fromMeals([meal]);

    expect(curve.doses).toEqual([]);
  });

  it('counts a meal with 0 mg of caffeine as nothing', () => {
    const meal = Meal.log(new Date(2026, 10, 14, 12, 0), [
      new ItemDraft('Apple (1 medium)', new Nutrition(95, 0, 25, 0, new Micronutrients({ caffeine: 0 }))),
    ]);

    const curve = CaffeineCurve.fromMeals([meal]);

    expect(curve.doses).toEqual([]);
  });

  it('counts a dose in full at its moment', () => {
    const curve = new CaffeineCurve([new CaffeineDose(new Date(2026, 10, 14, 8, 0), 95)]);

    const level = curve.levelAt(new Date(2026, 10, 14, 8, 0));

    expect(level).toBe(95);
  });

  it('halves a dose every 5 hours', () => {
    const curve = new CaffeineCurve([new CaffeineDose(new Date(2026, 10, 14, 8, 0), 95)]);

    const level = curve.levelAt(new Date(2026, 10, 14, 18, 0));

    expect(level).toBeCloseTo(23.75);
  });

  it('adds up what is left of every dose', () => {
    const curve = new CaffeineCurve([
      new CaffeineDose(new Date(2026, 10, 14, 8, 0), 100),
      new CaffeineDose(new Date(2026, 10, 14, 13, 0), 60),
    ]);

    const level = curve.levelAt(new Date(2026, 10, 14, 13, 0));

    expect(level).toBeCloseTo(110);
  });

  it('does not count a dose before it is taken', () => {
    const curve = new CaffeineCurve([new CaffeineDose(new Date(2026, 10, 14, 8, 0), 95)]);

    const level = curve.levelAt(new Date(2026, 10, 14, 7, 59));

    expect(level).toBe(0);
  });

  it('is 0 without doses', () => {
    const curve = new CaffeineCurve([]);

    const level = curve.levelAt(new Date(2026, 10, 14, 15, 0));

    expect(level).toBe(0);
  });

  it('needs a valid moment to read the level at', () => {
    const curve = new CaffeineCurve([]);

    expect(() => curve.levelAt(new Date(Number.NaN))).toThrow(
      'The moment to read the caffeine at is not a valid date.',
    );
  });
});
