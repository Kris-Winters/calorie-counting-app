import { ItemDraft } from '@/domain/shared/ItemDraft';
import { Micronutrients } from '@/domain/shared/Micronutrients';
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

  it('reads the micronutrients the AI knows, in their own units', async () => {
    const answer = JSON.stringify({
      stop_reason: 'end_turn',
      content: [
        {
          type: 'text',
          text: '{"items":[{"name":"Apple (1 medium)","calories":95,"protein":0.5,"carbs":25,"fat":0.3,"caffeine_mg":0,"fibre_g":4.4,"sugar_g":19,"salt_g":0,"vitamin_c_mg":8.4,"vitamin_d_ug":0,"vitamin_b12_ug":0,"calcium_mg":11,"iron_mg":null,"magnesium_mg":9,"potassium_mg":195,"zinc_mg":null}]}',
        },
      ],
    });
    jest
      .spyOn(globalThis, 'fetch')
      .mockResolvedValue({ ok: true, status: 200, text: async () => answer } as Response);
    const estimator = new AiNutritionEstimator('test-key');

    const drafts = await estimator.estimate('one medium apple');

    expect(drafts[0].nutrition.micros).toEqual(
      new Micronutrients({
        caffeine: 0,
        fibre: 4.4,
        sugar: 19,
        salt: 0,
        vitaminC: 8.4,
        vitaminD: 0,
        vitaminB12: 0,
        calcium: 11,
        iron: null,
        magnesium: 9,
        potassium: 195,
        zinc: null,
      }),
    );
  });

  it('leaves every micronutrient empty when the AI gives null for each', async () => {
    const answer = JSON.stringify({
      stop_reason: 'end_turn',
      content: [
        {
          type: 'text',
          text: '{"items":[{"name":"Stew (1 plate)","calories":650,"protein":40,"carbs":45,"fat":30,"caffeine_mg":null,"fibre_g":null,"sugar_g":null,"salt_g":null,"vitamin_c_mg":null,"vitamin_d_ug":null,"vitamin_b12_ug":null,"calcium_mg":null,"iron_mg":null,"magnesium_mg":null,"potassium_mg":null,"zinc_mg":null}]}',
        },
      ],
    });
    jest
      .spyOn(globalThis, 'fetch')
      .mockResolvedValue({ ok: true, status: 200, text: async () => answer } as Response);
    const estimator = new AiNutritionEstimator('test-key');

    const drafts = await estimator.estimate('stew at my mum’s');

    expect(drafts[0].nutrition.micros).toEqual(new Micronutrients());
  });

  it('leaves a micronutrient the AI does not mention empty', async () => {
    const answer = JSON.stringify({
      stop_reason: 'end_turn',
      content: [
        {
          type: 'text',
          text: '{"items":[{"name":"Black coffee (1 cup)","calories":2,"protein":0.3,"carbs":0,"fat":0,"caffeine_mg":95}]}',
        },
      ],
    });
    jest
      .spyOn(globalThis, 'fetch')
      .mockResolvedValue({ ok: true, status: 200, text: async () => answer } as Response);
    const estimator = new AiNutritionEstimator('test-key');

    const drafts = await estimator.estimate('a cup of black coffee');

    expect(drafts[0].nutrition.micros).toEqual(new Micronutrients({ caffeine: 95 }));
  });

  it('does not take a negative micronutrient', async () => {
    const answer = JSON.stringify({
      stop_reason: 'end_turn',
      content: [
        {
          type: 'text',
          text: '{"items":[{"name":"Apple (1 medium)","calories":95,"protein":0.5,"carbs":25,"fat":0.3,"fibre_g":-4.4}]}',
        },
      ],
    });
    jest
      .spyOn(globalThis, 'fetch')
      .mockResolvedValue({ ok: true, status: 200, text: async () => answer } as Response);
    const estimator = new AiNutritionEstimator('test-key');

    await expect(estimator.estimate('one medium apple')).rejects.toThrow(
      'The AI gave impossible numbers for "Apple (1 medium)"; try again.',
    );
  });

  it('does not take a micronutrient that is not a number', async () => {
    const answer = JSON.stringify({
      stop_reason: 'end_turn',
      content: [
        {
          type: 'text',
          text: '{"items":[{"name":"Apple (1 medium)","calories":95,"protein":0.5,"carbs":25,"fat":0.3,"iron_mg":"a little"}]}',
        },
      ],
    });
    jest
      .spyOn(globalThis, 'fetch')
      .mockResolvedValue({ ok: true, status: 200, text: async () => answer } as Response);
    const estimator = new AiNutritionEstimator('test-key');

    await expect(estimator.estimate('one medium apple')).rejects.toThrow(
      'The AI gave impossible numbers for "Apple (1 medium)"; try again.',
    );
  });
});
