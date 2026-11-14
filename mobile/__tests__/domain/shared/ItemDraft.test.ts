import { ItemDraft } from '@/domain/shared/ItemDraft';
import { Nutrition } from '@/domain/shared/Nutrition';

describe('ItemDraft', () => {
  it('needs a name', () => {
    const nutrition = new Nutrition(530, 34, 55, 19);

    expect(() => new ItemDraft('   ', nutrition)).toThrow('An item needs a name.');
  });

  it('has portion 1 when no portion is given', () => {
    const draft = new ItemDraft('Chicken wrap large', new Nutrition(530, 34, 55, 19));

    expect(draft.portion).toBe(1);
  });

  it('does not take a portion of 0', () => {
    const nutrition = new Nutrition(515, 25, 66, 17);

    expect(() => new ItemDraft('Spaghetti bolognese', nutrition, 0)).toThrow(
      'A portion must be above 0.',
    );
  });

  it('does not take a negative portion', () => {
    const nutrition = new Nutrition(515, 25, 66, 17);

    expect(() => new ItemDraft('Spaghetti bolognese', nutrition, -0.5)).toThrow(
      'A portion must be above 0.',
    );
  });

  it('does not take a portion that is not a number', () => {
    const nutrition = new Nutrition(515, 25, 66, 17);

    expect(() => new ItemDraft('Spaghetti bolognese', nutrition, Number.NaN)).toThrow(
      'A portion must be above 0.',
    );
  });

  it('counts half a portion as half its numbers, with the kcal rounded', () => {
    const draft = new ItemDraft(
      'Spaghetti bolognese (large plate, about 450 g)',
      new Nutrition(515, 25, 66, 17),
      0.5,
    );

    expect(draft.total()).toEqual(new Nutrition(258, 12.5, 33, 8.5));
  });

  it('counts one and a half portions as one and a half times its numbers', () => {
    const draft = new ItemDraft(
      'Spaghetti bolognese (large plate, about 450 g)',
      new Nutrition(515, 25, 66, 17),
      1.5,
    );

    expect(draft.total()).toEqual(new Nutrition(773, 37.5, 99, 25.5));
  });

  it('gives clean grams for a fine-tuned portion', () => {
    const draft = new ItemDraft(
      'Spaghetti bolognese (large plate, about 450 g)',
      new Nutrition(515, 25, 66, 17),
      1.1,
    );

    expect(draft.total()).toEqual(new Nutrition(567, 27.5, 72.6, 18.7));
  });
});
