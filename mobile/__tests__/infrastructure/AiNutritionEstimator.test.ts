import { ItemDraft } from '@/domain/shared/ItemDraft';
import { Nutrition } from '@/domain/shared/Nutrition';
import { AiNutritionEstimator } from '@/infrastructure/AiNutritionEstimator';

afterEach(() => {
  jest.restoreAllMocks();
});

describe('AiNutritionEstimator', () => {
  it('turns the answer of the AI into item drafts', async () => {
    const answer = JSON.stringify({
      stop_reason: 'end_turn',
      content: [
        {
          type: 'text',
          text: '{"items":[{"name":"Chicken wrap large","calories":530,"protein":34,"carbs":55,"fat":19}]}',
        },
      ],
    });
    jest
      .spyOn(globalThis, 'fetch')
      .mockResolvedValue({ ok: true, status: 200, text: async () => answer } as Response);
    const estimator = new AiNutritionEstimator('test-key');

    const drafts = await estimator.estimate('a large chicken wrap');

    expect(drafts).toEqual([new ItemDraft('Chicken wrap large', new Nutrition(530, 34, 55, 19))]);
  });
});
