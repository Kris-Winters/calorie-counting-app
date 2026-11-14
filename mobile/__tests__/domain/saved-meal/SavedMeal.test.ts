import { SavedMeal } from '@/domain/saved-meal/SavedMeal';
import { ItemDraft } from '@/domain/shared/ItemDraft';
import { Nutrition } from '@/domain/shared/Nutrition';

describe('SavedMeal', () => {
  it('needs a name', () => {
    const items = [new ItemDraft('Chicken wrap large', new Nutrition(530, 34, 55, 19))];

    expect(() => SavedMeal.create('   ', items)).toThrow('A saved meal needs a name.');
  });
});
