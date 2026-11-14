import { Meal } from '@/domain/meal/Meal';
import { ItemDraft } from '@/domain/shared/ItemDraft';
import { Nutrition } from '@/domain/shared/Nutrition';

describe('Meal', () => {
  it('needs at least one item', () => {
    const eatenAt = new Date(2026, 10, 14, 12, 30);

    expect(() => Meal.log(eatenAt, [])).toThrow('A meal needs at least one item.');
  });

  it('counts each item in its total as its numbers times its portion', () => {
    const meal = Meal.log(new Date(2026, 10, 14, 19, 0), [
      new ItemDraft(
        'Spaghetti bolognese (large plate, about 450 g)',
        new Nutrition(515, 25, 66, 17),
        0.5,
      ),
      new ItemDraft('Red wine (1 glass, 150 ml)', new Nutrition(125, 0, 4, 0)),
    ]);

    expect(meal.total()).toEqual(new Nutrition(383, 12.5, 37, 8.5));
  });

  it('keeps the portion of a draft when it is logged', () => {
    const meal = Meal.log(new Date(2026, 10, 14, 19, 0), [
      new ItemDraft(
        'Spaghetti bolognese (large plate, about 450 g)',
        new Nutrition(515, 25, 66, 17),
        0.5,
      ),
    ]);

    expect(meal.items[0].portion).toBe(0.5);
  });

  it('adds an item with its portion', () => {
    const meal = Meal.log(new Date(2026, 10, 14, 19, 0), [
      new ItemDraft('Red wine (1 glass, 150 ml)', new Nutrition(125, 0, 4, 0)),
    ]);

    meal.addItem(
      'Spaghetti bolognese (large plate, about 450 g)',
      new Nutrition(515, 25, 66, 17),
      0.5,
    );

    expect(meal.items[1].portion).toBe(0.5);
  });

  it('changes the portion of an item', () => {
    const meal = Meal.log(new Date(2026, 10, 14, 19, 0), [
      new ItemDraft(
        'Spaghetti bolognese (large plate, about 450 g)',
        new Nutrition(515, 25, 66, 17),
      ),
    ]);

    meal.changeItem(
      meal.items[0].id,
      'Spaghetti bolognese (large plate, about 450 g)',
      new Nutrition(515, 25, 66, 17),
      1.5,
    );

    expect(meal.items[0].portion).toBe(1.5);
  });

  it('does not change an item to a portion of 0', () => {
    const meal = Meal.log(new Date(2026, 10, 14, 19, 0), [
      new ItemDraft(
        'Spaghetti bolognese (large plate, about 450 g)',
        new Nutrition(515, 25, 66, 17),
      ),
    ]);

    expect(() =>
      meal.changeItem(
        meal.items[0].id,
        'Spaghetti bolognese (large plate, about 450 g)',
        new Nutrition(515, 25, 66, 17),
        0,
      ),
    ).toThrow('A portion must be above 0.');
  });
});
