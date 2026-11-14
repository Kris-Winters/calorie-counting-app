import { ItemDraft } from '@/domain/shared/ItemDraft';
import { Nutrition } from '@/domain/shared/Nutrition';

describe('ItemDraft', () => {
  it('needs a name', () => {
    const nutrition = new Nutrition(530, 34, 55, 19);

    expect(() => new ItemDraft('   ', nutrition)).toThrow('An item needs a name.');
  });
});
