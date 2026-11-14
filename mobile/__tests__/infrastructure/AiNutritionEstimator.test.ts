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

  it('gives each item portion 1', async () => {
    const answer = JSON.stringify({
      stop_reason: 'end_turn',
      content: [
        {
          type: 'text',
          text: '{"items":[{"name":"Spaghetti bolognese (large plate, about 450 g)","calories":515,"protein":25,"carbs":66,"fat":17}]}',
        },
      ],
    });
    jest
      .spyOn(globalThis, 'fetch')
      .mockResolvedValue({ ok: true, status: 200, text: async () => answer } as Response);
    const estimator = new AiNutritionEstimator('test-key');

    const drafts = await estimator.estimate('a large plate of spaghetti bolognese');

    expect(drafts[0].portion).toBe(1);
  });
});
