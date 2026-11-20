import { Barcode } from '@/domain/product/Barcode';
import { Unit } from '@/domain/product/Unit';
import { ItemDraft } from '@/domain/shared/ItemDraft';
import { Micronutrients } from '@/domain/shared/Micronutrients';
import { Nutrition } from '@/domain/shared/Nutrition';
import { AiNutritionEstimator } from '@/infrastructure/AiNutritionEstimator';

const photo = { base64: 'aGVsbG8=', mediaType: 'image/jpeg' } as const;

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

  it('turns the label the AI read into a product with its values per 100', async () => {
    const answer = JSON.stringify({
      stop_reason: 'end_turn',
      content: [
        {
          type: 'text',
          text: '{"found":true,"name":"Alpro Soya Original","per":"100ml","calories":39,"protein":3,"carbs":2.5,"fat":1.8,"serving_size":200}',
        },
      ],
    });
    jest
      .spyOn(globalThis, 'fetch')
      .mockResolvedValue({ ok: true, status: 200, text: async () => answer } as Response);
    const estimator = new AiNutritionEstimator('test-key');

    const product = await estimator.readLabel(new Barcode('5411188080213'), photo);

    expect(product.draftFor(100)).toEqual(
      new ItemDraft('Alpro Soya Original, 100 ml', new Nutrition(39, 3, 2.5, 1.8)),
    );
  });

  it('gives the product read from a label the barcode it was asked for', async () => {
    const answer = JSON.stringify({
      stop_reason: 'end_turn',
      content: [
        {
          type: 'text',
          text: '{"found":true,"name":"Alpro Soya Original","per":"100ml","calories":39,"protein":3,"carbs":2.5,"fat":1.8,"serving_size":200}',
        },
      ],
    });
    jest
      .spyOn(globalThis, 'fetch')
      .mockResolvedValue({ ok: true, status: 200, text: async () => answer } as Response);
    const estimator = new AiNutritionEstimator('test-key');

    const product = await estimator.readLabel(new Barcode('5411188080213'), photo);

    expect(product.barcode).toEqual(new Barcode('5411188080213'));
  });

  it('counts a label per 100 g in grams', async () => {
    const answer = JSON.stringify({
      stop_reason: 'end_turn',
      content: [
        {
          type: 'text',
          text: '{"found":true,"name":"Dark chocolate","per":"100g","calories":580,"protein":9,"carbs":31,"fat":44,"serving_size":null}',
        },
      ],
    });
    jest
      .spyOn(globalThis, 'fetch')
      .mockResolvedValue({ ok: true, status: 200, text: async () => answer } as Response);
    const estimator = new AiNutritionEstimator('test-key');

    const product = await estimator.readLabel(new Barcode('96385074'), photo);

    expect(product.unit).toBe(Unit.GRAM);
  });

  it('takes the serving size printed on the label', async () => {
    const answer = JSON.stringify({
      stop_reason: 'end_turn',
      content: [
        {
          type: 'text',
          text: '{"found":true,"name":"Alpro Soya Original","per":"100ml","calories":39,"protein":3,"carbs":2.5,"fat":1.8,"serving_size":200}',
        },
      ],
    });
    jest
      .spyOn(globalThis, 'fetch')
      .mockResolvedValue({ ok: true, status: 200, text: async () => answer } as Response);
    const estimator = new AiNutritionEstimator('test-key');

    const product = await estimator.readLabel(new Barcode('5411188080213'), photo);

    expect(product.servingSize).toBe(200);
  });

  it('reads the micronutrients printed on a label', async () => {
    const answer = JSON.stringify({
      stop_reason: 'end_turn',
      content: [
        {
          type: 'text',
          text: '{"found":true,"name":"Alpro Soya Original","per":"100ml","calories":39,"protein":3,"carbs":2.5,"fat":1.8,"serving_size":null,"caffeine_mg":null,"fibre_g":0.6,"sugar_g":2.5,"salt_g":0.09,"vitamin_c_mg":null,"vitamin_d_ug":0.75,"vitamin_b12_ug":0.38,"calcium_mg":120,"iron_mg":null,"magnesium_mg":null,"potassium_mg":null,"zinc_mg":null}',
        },
      ],
    });
    jest
      .spyOn(globalThis, 'fetch')
      .mockResolvedValue({ ok: true, status: 200, text: async () => answer } as Response);
    const estimator = new AiNutritionEstimator('test-key');

    const product = await estimator.readLabel(new Barcode('5411188080213'), photo);

    expect(product.per100.micros).toEqual(
      new Micronutrients({
        fibre: 0.6,
        sugar: 2.5,
        salt: 0.09,
        vitaminD: 0.75,
        vitaminB12: 0.38,
        calcium: 120,
      }),
    );
  });

  it('calls a product without a name a scanned product', async () => {
    const answer = JSON.stringify({
      stop_reason: 'end_turn',
      content: [
        {
          type: 'text',
          text: '{"found":true,"name":"  ","per":"100g","calories":580,"protein":9,"carbs":31,"fat":44,"serving_size":null}',
        },
      ],
    });
    jest
      .spyOn(globalThis, 'fetch')
      .mockResolvedValue({ ok: true, status: 200, text: async () => answer } as Response);
    const estimator = new AiNutritionEstimator('test-key');

    const product = await estimator.readLabel(new Barcode('96385074'), photo);

    expect(product.name).toBe('Scanned product');
  });

  it('says so when the photo shows no nutrition table', async () => {
    const answer = JSON.stringify({
      stop_reason: 'end_turn',
      content: [
        {
          type: 'text',
          text: '{"found":false,"name":"","per":"100g","calories":0,"protein":0,"carbs":0,"fat":0,"serving_size":null}',
        },
      ],
    });
    jest
      .spyOn(globalThis, 'fetch')
      .mockResolvedValue({ ok: true, status: 200, text: async () => answer } as Response);
    const estimator = new AiNutritionEstimator('test-key');

    await expect(estimator.readLabel(new Barcode('96385074'), photo)).rejects.toThrow(
      'No nutrition table could be read on this photo; take a sharp photo of the table on the package.',
    );
  });

  it('does not take impossible numbers from a label', async () => {
    const answer = JSON.stringify({
      stop_reason: 'end_turn',
      content: [
        {
          type: 'text',
          text: '{"found":true,"name":"Dark chocolate","per":"100g","calories":580,"protein":-9,"carbs":31,"fat":44,"serving_size":null}',
        },
      ],
    });
    jest
      .spyOn(globalThis, 'fetch')
      .mockResolvedValue({ ok: true, status: 200, text: async () => answer } as Response);
    const estimator = new AiNutritionEstimator('test-key');

    await expect(estimator.readLabel(new Barcode('96385074'), photo)).rejects.toThrow(
      'The AI read impossible numbers from this label; take the photo again.',
    );
  });

  it('does not take a serving size of 0 from a label', async () => {
    const answer = JSON.stringify({
      stop_reason: 'end_turn',
      content: [
        {
          type: 'text',
          text: '{"found":true,"name":"Dark chocolate","per":"100g","calories":580,"protein":9,"carbs":31,"fat":44,"serving_size":0}',
        },
      ],
    });
    jest
      .spyOn(globalThis, 'fetch')
      .mockResolvedValue({ ok: true, status: 200, text: async () => answer } as Response);
    const estimator = new AiNutritionEstimator('test-key');

    await expect(estimator.readLabel(new Barcode('96385074'), photo)).rejects.toThrow(
      'The AI read impossible numbers from this label; take the photo again.',
    );
  });

  it('does not take a label per something other than 100 g or 100 ml', async () => {
    const answer = JSON.stringify({
      stop_reason: 'end_turn',
      content: [
        {
          type: 'text',
          text: '{"found":true,"name":"Dark chocolate","per":"serving","calories":580,"protein":9,"carbs":31,"fat":44,"serving_size":null}',
        },
      ],
    });
    jest
      .spyOn(globalThis, 'fetch')
      .mockResolvedValue({ ok: true, status: 200, text: async () => answer } as Response);
    const estimator = new AiNutritionEstimator('test-key');

    await expect(estimator.readLabel(new Barcode('96385074'), photo)).rejects.toThrow(
      'The AI read impossible numbers from this label; take the photo again.',
    );
  });

  it('says so when the AI declines to read a label', async () => {
    const answer = JSON.stringify({ stop_reason: 'refusal', content: [] });
    jest
      .spyOn(globalThis, 'fetch')
      .mockResolvedValue({ ok: true, status: 200, text: async () => answer } as Response);
    const estimator = new AiNutritionEstimator('test-key');

    await expect(estimator.readLabel(new Barcode('96385074'), photo)).rejects.toThrow(
      'The AI declined to read this label; try another photo.',
    );
  });

  it('does not read a label without an API key', async () => {
    const estimator = new AiNutritionEstimator('');

    await expect(estimator.readLabel(new Barcode('96385074'), photo)).rejects.toThrow(
      'The AI is not set up: add your Claude API key as EXPO_PUBLIC_ANTHROPIC_API_KEY in mobile/.env and restart Expo.',
    );
  });

  it('does not send an empty photo', async () => {
    const estimator = new AiNutritionEstimator('test-key');

    await expect(
      estimator.readLabel(new Barcode('96385074'), { base64: '', mediaType: 'image/jpeg' }),
    ).rejects.toThrow('There is no photo to read; take it again.');
  });

  it('turns the answer of the AI about a photo of a meal into item drafts', async () => {
    const answer = JSON.stringify({
      stop_reason: 'end_turn',
      content: [
        {
          type: 'text',
          text: '{"items":[{"name":"Basmati rice (1½ cups)","calories":310,"protein":6,"carbs":68,"fat":1}]}',
        },
      ],
    });
    jest
      .spyOn(globalThis, 'fetch')
      .mockResolvedValue({ ok: true, status: 200, text: async () => answer } as Response);
    const estimator = new AiNutritionEstimator('test-key');

    const drafts = await estimator.estimatePhoto(photo, '');

    expect(drafts).toEqual([new ItemDraft('Basmati rice (1½ cups)', new Nutrition(310, 6, 68, 1))]);
  });

  it('sends the note along with the photo of a meal', async () => {
    const answer = JSON.stringify({ stop_reason: 'end_turn', content: [{ type: 'text', text: '{"items":[]}' }] });
    const send = jest
      .spyOn(globalThis, 'fetch')
      .mockResolvedValue({ ok: true, status: 200, text: async () => answer } as Response);
    const estimator = new AiNutritionEstimator('test-key');

    await estimator.estimatePhoto(photo, 'The spinach was cooked in butter');

    expect(send.mock.calls[0][1]?.body).toContain('Estimate this meal. My note: The spinach was cooked in butter');
  });

  it('sends the photo of a meal to the AI', async () => {
    const answer = JSON.stringify({ stop_reason: 'end_turn', content: [{ type: 'text', text: '{"items":[]}' }] });
    const send = jest
      .spyOn(globalThis, 'fetch')
      .mockResolvedValue({ ok: true, status: 200, text: async () => answer } as Response);
    const estimator = new AiNutritionEstimator('test-key');

    await estimator.estimatePhoto(photo, '');

    expect(send.mock.calls[0][1]?.body).toContain(
      '{"type":"image","source":{"type":"base64","media_type":"image/jpeg","data":"aGVsbG8="}}',
    );
  });

  it('says so when the AI declines to estimate a photo of a meal', async () => {
    const answer = JSON.stringify({ stop_reason: 'refusal', content: [] });
    jest
      .spyOn(globalThis, 'fetch')
      .mockResolvedValue({ ok: true, status: 200, text: async () => answer } as Response);
    const estimator = new AiNutritionEstimator('test-key');

    await expect(estimator.estimatePhoto(photo, '')).rejects.toThrow(
      'The AI declined to estimate this photo; try another photo.',
    );
  });

  it('does not send an empty photo of a meal', async () => {
    const estimator = new AiNutritionEstimator('test-key');

    await expect(estimator.estimatePhoto({ base64: '', mediaType: 'image/jpeg' }, '')).rejects.toThrow(
      'There is no photo to read; take it again.',
    );
  });
});
