import type { Barcode } from '@/domain/product/Barcode';
import { Product } from '@/domain/product/Product';
import { Unit } from '@/domain/product/Unit';
import { ItemDraft } from '@/domain/shared/ItemDraft';
import {
  MICRONUTRIENT_KEYS,
  type MicronutrientAmounts,
  type MicronutrientKey,
  Micronutrients,
} from '@/domain/shared/Micronutrients';
import { Nutrition } from '@/domain/shared/Nutrition';
import type { Image, NutritionEstimator } from '@/domain/meal/NutritionEstimator';

const API_URL = 'https://api.anthropic.com/v1/messages';
const API_VERSION = '2026-10-21';
const MODEL = 'claude-opus-5-5';
const MAX_TOKENS = 8192;
const TIMEOUT_MS = 45_000;
const RETRY_PAUSE_MS = 1_000;
const GENERIC_FAILURE = 'Something went wrong while asking the AI; try again.';

const INSTRUCTIONS = `You estimate the nutrition of food and drink for a personal calorie-counting app. The user has typed a short description of something they ate or drank. The app shows your estimate as a list of items, which the user checks and corrects before saving it.

Split the description into the separate foods and drinks it mentions, one item for each. The app has no separate field for amounts, so the name of each item has to carry its portion, for example "2 slices of wholemeal bread" or "1 glass of semi-skimmed milk (250 ml)". When the user gave no portion, assume a normal single serving and say in the name which serving you assumed, so the user can see it and correct it.

For each item, give the energy in whole kilocalories and the protein, carbohydrates and fat in grams; the grams may have decimals. Base the numbers on typical values for that food as it is usually prepared and on the portion in the name. A best estimate is more useful to the user than no answer, so estimate even when the description is vague.

Each item also has twelve micronutrients: caffeine, fibre, sugar, salt, vitamin C, vitamin D, vitamin B12, calcium, iron, magnesium, potassium and zinc. Fibre, sugar and salt are in grams, vitamin D and vitamin B12 in micrograms, and the other seven in milligrams, as the field names say. Salt means salt, not sodium. For these the rule is the opposite of the one for calories and macros: give a number only when the description makes the amount known, which is when it is a plain food or drink in a clear amount, such as one medium apple, a cup of black coffee or a glass of milk, so that its typical values are well established. For a mixed or home-made dish, a restaurant meal, or anything whose recipe or amount you would have to guess, give null. The app adds these amounts up over a day and shows them as facts, with no way for the user to see which ones were guessed, so a guessed number misleads while null honestly says the amount is not known. Give 0 only when the food has none of it, such as caffeine in an apple; 0 means none, null means not known.

Write the names in the language the user wrote in. If the text does not mention anything eaten or drunk, return an empty list.`;

const PHOTO_INSTRUCTIONS = `You estimate the nutrition of food and drink for a personal calorie-counting app. The user has taken a photo of a meal they are eating or just ate, and may add a short note about what the photo cannot show, such as the butter something was cooked in, a sauce underneath, or that they ate only half. The app shows your estimate as a list of items, which the user checks and corrects before saving it.

Split the meal into the separate foods and drinks you see, one item for each. Add an item for anything the note mentions that the photo cannot show, such as cooking fat or a drink out of frame, and follow the note where it changes what you see, such as an amount eaten. The app has no separate field for amounts, so the name of each item has to carry its portion as you judge it from the photo, for example "Basmati rice (1½ cups)" or "Chicken thigh (1 large)".

For each item, give the energy in whole kilocalories and the protein, carbohydrates and fat in grams; the grams may have decimals. Base the numbers on typical values for that food as it looks prepared and on the portion in the name. A best estimate is more useful to the user than no answer, so estimate even when the photo is not sharp.

Each item also has twelve micronutrients: caffeine, fibre, sugar, salt, vitamin C, vitamin D, vitamin B12, calcium, iron, magnesium, potassium and zinc. Fibre, sugar and salt are in grams, vitamin D and vitamin B12 in micrograms, and the other seven in milligrams, as the field names say. Salt means salt, not sodium. For these the rule is the opposite of the one for calories and macros: give a number only when the photo and the note make the amount known, which is when it is a plain food or drink in a clear amount, such as one medium apple, a cup of black coffee or a glass of milk, so that its typical values are well established. For a mixed or home-made dish, a restaurant meal, or anything whose recipe or amount you would have to guess, give null. The app adds these amounts up over a day and shows them as facts, with no way for the user to see which ones were guessed, so a guessed number misleads while null honestly says the amount is not known. Give 0 only when the food has none of it, such as caffeine in an apple; 0 means none, null means not known.

Write the names in the language of the note, or in English when there is no note. If the photo shows no food or drink, return an empty list.`;

const MICRONUTRIENT_FIELDS: Record<MicronutrientKey, string> = {
  caffeine: 'caffeine_mg',
  fibre: 'fibre_g',
  sugar: 'sugar_g',
  salt: 'salt_g',
  vitaminC: 'vitamin_c_mg',
  vitaminD: 'vitamin_d_ug',
  vitaminB12: 'vitamin_b12_ug',
  calcium: 'calcium_mg',
  iron: 'iron_mg',
  magnesium: 'magnesium_mg',
  potassium: 'potassium_mg',
  zinc: 'zinc_mg',
};

const MICRONUTRIENT_FIELD_NAMES = MICRONUTRIENT_KEYS.map((key) => MICRONUTRIENT_FIELDS[key]);

const ANSWER_SCHEMA = {
  type: 'object',
  properties: {
    items: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          name: { type: 'string' },
          calories: { type: 'integer' },
          protein: { type: 'number' },
          carbs: { type: 'number' },
          fat: { type: 'number' },
          ...Object.fromEntries(MICRONUTRIENT_FIELD_NAMES.map((field) => [field, { type: ['number', 'null'] }])),
        },
        required: ['name', 'calories', 'protein', 'carbs', 'fat', ...MICRONUTRIENT_FIELD_NAMES],
        additionalProperties: false,
      },
    },
  },
  required: ['items'],
  additionalProperties: false,
};

const LABEL_INSTRUCTIONS = `You read the nutrition table on a photo of a packaged food or drink for a personal calorie-counting app. The app keeps the product with its values per 100 g or per 100 ml, and the user checks them before saving.

Set found to true only when the photo shows a nutrition table you can read. When it does not, set found to false; the other fields are then ignored, so fill them with an empty name, zeros and nulls.

Give a short name for the product, such as its brand and product name as printed on the package. When the photo shows no name, give the best short name you can from what you see, such as "Soy drink" or "Dark chocolate". Write it in the language printed on the package.

Set per to "100g" when the table gives its values per 100 g, and to "100ml" when it gives them per 100 ml. Give the energy in whole kilocalories (kcal), not kilojoules; when the label gives only kJ, divide by 4.184. Give the protein, carbohydrates and fat in grams; they may have decimals. When the label gives its values only per serving, convert them to per 100 g or per 100 ml with the serving size printed on it: the value times 100 divided by the serving size. When it gives both, use the values per 100.

Give serving_size as the serving the label prints, as a number in grams when per is "100g" or in millilitres when per is "100ml". Give null when no serving is printed or when it cannot be given in that unit.

The product also has twelve micronutrients: caffeine, fibre, sugar, salt, vitamin C, vitamin D, vitamin B12, calcium, iron, magnesium, potassium and zinc. Fibre, sugar and salt are in grams, vitamin D and vitamin B12 in micrograms, and the other seven in milligrams, as the field names say, per 100 g or per 100 ml like the other numbers. Give a number only when the label prints it; otherwise give null, and never estimate one from what the product usually holds. Salt means salt, not sodium: when the label gives only sodium, give salt as sodium times 2.5. Give 0 only when the label prints 0.`;

const LABEL_SCHEMA = {
  type: 'object',
  properties: {
    found: { type: 'boolean' },
    name: { type: 'string' },
    per: { type: 'string', enum: ['100g', '100ml'] },
    calories: { type: 'integer' },
    protein: { type: 'number' },
    carbs: { type: 'number' },
    fat: { type: 'number' },
    serving_size: { type: ['number', 'null'] },
    ...Object.fromEntries(MICRONUTRIENT_FIELD_NAMES.map((field) => [field, { type: ['number', 'null'] }])),
  },
  required: [
    'found',
    'name',
    'per',
    'calories',
    'protein',
    'carbs',
    'fat',
    'serving_size',
    ...MICRONUTRIENT_FIELD_NAMES,
  ],
  additionalProperties: false,
};

const UNNAMED_PRODUCT = 'Scanned product';
// The API takes an image of at most 10 MB, counted as base64.
const MAX_PHOTO_LENGTH = 10_000_000;

type Wording = { refused: string; cutOff: string };

const ESTIMATE_WORDING: Wording = {
  refused: 'The AI declined to estimate this meal; try describing it differently.',
  cutOff: 'The AI’s answer was cut off; try a shorter description.',
};

const PHOTO_WORDING: Wording = {
  refused: 'The AI declined to estimate this photo; try another photo.',
  cutOff: 'The AI’s answer was cut off; try again.',
};

const LABEL_WORDING: Wording = {
  refused: 'The AI declined to read this label; try another photo.',
  cutOff: 'The AI’s answer was cut off; try again.',
};

type Attempt =
  | { kind: 'answered'; body: string }
  | { kind: 'rejected'; status: number }
  | { kind: 'timedOut' }
  | { kind: 'unreachable' };

export class AiNutritionEstimator implements NutritionEstimator {
  private readonly apiKey: string | null;

  constructor(apiKey: string | undefined) {
    const key = apiKey?.trim() ?? '';
    this.apiKey = key === '' ? null : key;
  }

  async estimate(description: string): Promise<readonly ItemDraft[]> {
    const apiKey = this.requireApiKey();
    const text = description.trim();
    if (text === '') {
      return [];
    }
    const message = await this.ask(apiKey, INSTRUCTIONS, text, ANSWER_SCHEMA);
    const answer = readAnswer(message, ESTIMATE_WORDING);
    if (!isRecord(answer) || !Array.isArray(answer.items)) {
      throw unreadableAnswer();
    }
    return answer.items.map((item) => toDraft(item));
  }

  async estimatePhoto(photo: Image, note: string): Promise<readonly ItemDraft[]> {
    const apiKey = this.requireApiKey();
    checkPhoto(photo);
    const text = note.trim();
    const content = [
      imageBlock(photo),
      { type: 'text', text: text === '' ? 'Estimate this meal.' : `Estimate this meal. My note: ${text}` },
    ];
    const message = await this.ask(apiKey, PHOTO_INSTRUCTIONS, content, ANSWER_SCHEMA);
    const answer = readAnswer(message, PHOTO_WORDING);
    if (!isRecord(answer) || !Array.isArray(answer.items)) {
      throw unreadableAnswer();
    }
    return answer.items.map((item) => toDraft(item));
  }

  async readLabel(barcode: Barcode, photo: Image): Promise<Product> {
    const apiKey = this.requireApiKey();
    checkPhoto(photo);
    const content = [imageBlock(photo), { type: 'text', text: 'Read the nutrition table on this label.' }];
    const message = await this.ask(apiKey, LABEL_INSTRUCTIONS, content, LABEL_SCHEMA);
    return toProduct(barcode, readAnswer(message, LABEL_WORDING));
  }

  private requireApiKey(): string {
    if (this.apiKey === null) {
      throw new Error(
        'The AI is not set up: add your Claude API key as EXPO_PUBLIC_ANTHROPIC_API_KEY in mobile/.env and restart Expo.',
      );
    }
    return this.apiKey;
  }

  private async ask(
    apiKey: string,
    instructions: string,
    content: string | readonly object[],
    schema: object,
  ): Promise<unknown> {
    const body = JSON.stringify({
      model: MODEL,
      max_tokens: MAX_TOKENS,
      system: instructions,
      messages: [{ role: 'user', content }],
      output_config: {
        effort: 'low',
        format: { type: 'json_schema', schema },
      },
    });
    let attempt = await this.send(apiKey, body);
    if (isWorthRetrying(attempt)) {
      await pause(RETRY_PAUSE_MS);
      attempt = await this.send(apiKey, body);
    }
    if (attempt.kind !== 'answered') {
      throw new Error(this.explain(attempt));
    }
    try {
      return JSON.parse(attempt.body);
    } catch {
      throw new Error(GENERIC_FAILURE);
    }
  }

  private async send(apiKey: string, body: string): Promise<Attempt> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
    try {
      const response = await fetch(API_URL, {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          'x-api-key': apiKey,
          'anthropic-version': API_VERSION,
        },
        body,
        signal: controller.signal,
      });
      if (!response.ok) {
        return { kind: 'rejected', status: response.status };
      }
      return { kind: 'answered', body: await response.text() };
    } catch {
      return controller.signal.aborted ? { kind: 'timedOut' } : { kind: 'unreachable' };
    } finally {
      clearTimeout(timer);
    }
  }

  private explain(attempt: Exclude<Attempt, { kind: 'answered' }>): string {
    if (attempt.kind === 'timedOut') {
      return 'The AI took too long to answer; check your connection and try again.';
    }
    if (attempt.kind === 'unreachable') {
      return 'The AI could not be reached; check your internet connection and try again.';
    }
    const { status } = attempt;
    if (status === 401) {
      return 'The Claude API key was not accepted; check EXPO_PUBLIC_ANTHROPIC_API_KEY in mobile/.env.';
    }
    if (status === 403 || status === 404) {
      return 'This Claude API key is not allowed to use the AI model.';
    }
    if (status === 402) {
      return 'The Claude API account has run out of credit.';
    }
    if (status === 429 || status === 529) {
      return 'The AI is busy right now; wait a moment and try again.';
    }
    if (status >= 500) {
      return 'The AI service is having problems right now; try again later.';
    }
    return GENERIC_FAILURE;
  }

}

function checkPhoto(photo: Image): void {
  if (photo.base64 === '') {
    throw new Error('There is no photo to read; take it again.');
  }
  if (photo.base64.length > MAX_PHOTO_LENGTH) {
    throw new Error('This photo is too large to send to the AI; take it again.');
  }
}

function imageBlock(photo: Image): object {
  return { type: 'image', source: { type: 'base64', media_type: photo.mediaType, data: photo.base64 } };
}

function readAnswer(message: unknown, wording: Wording): unknown {
  const stopReason = isRecord(message) ? message.stop_reason : undefined;
  if (stopReason === 'refusal') {
    throw new Error(wording.refused);
  }
  if (stopReason === 'max_tokens' || stopReason === 'model_context_window_exceeded') {
    throw new Error(wording.cutOff);
  }
  if (stopReason !== 'end_turn' || !isRecord(message) || !Array.isArray(message.content)) {
    throw unreadableAnswer();
  }
  const json = message.content
    .map((block) =>
      isRecord(block) && block.type === 'text' && typeof block.text === 'string' ? block.text : '',
    )
    .join('');
  try {
    return JSON.parse(json);
  } catch {
    throw unreadableAnswer();
  }
}

function unreadableAnswer(): Error {
  return new Error('The AI’s answer could not be read; try again.');
}

function toDraft(item: unknown): ItemDraft {
  if (!isRecord(item) || typeof item.name !== 'string' || item.name.trim() === '') {
    throw new Error('The AI gave an item without a name; try again.');
  }
  const name = item.name.trim();
  const numbers = macrosOf(item);
  const micros = microsOf(item);
  if (numbers === null || micros === null) {
    throw new Error(`The AI gave impossible numbers for "${name}"; try again.`);
  }
  return new ItemDraft(name, toNutrition(numbers, micros));
}

function toProduct(barcode: Barcode, answer: unknown): Product {
  if (!isRecord(answer) || typeof answer.found !== 'boolean' || typeof answer.name !== 'string') {
    throw unreadableAnswer();
  }
  if (!answer.found) {
    throw new Error('No nutrition table could be read on this photo; take a sharp photo of the table on the package.');
  }
  const unit = answer.per === '100g' ? Unit.GRAM : answer.per === '100ml' ? Unit.MILLILITRE : null;
  const numbers = macrosOf(answer);
  const micros = microsOf(answer);
  const servingSize = answer.serving_size;
  const validServingSize =
    servingSize === null || (typeof servingSize === 'number' && Number.isFinite(servingSize) && servingSize > 0);
  if (unit === null || numbers === null || micros === null || !validServingSize) {
    throw new Error('The AI read impossible numbers from this label; take the photo again.');
  }
  const name = answer.name.trim() === '' ? UNNAMED_PRODUCT : answer.name.trim();
  return new Product(barcode, name, toNutrition(numbers, micros), unit, servingSize);
}

type Macros = { calories: number; protein: number; carbs: number; fat: number };

function macrosOf(record: Record<string, unknown>): Macros | null {
  const { calories, protein, carbs, fat } = record;
  if (!isAmount(calories) || !isAmount(protein) || !isAmount(carbs) || !isAmount(fat)) {
    return null;
  }
  return { calories, protein, carbs, fat };
}

// A micronutrient the AI does not give is not known; one that is not an amount makes the whole answer impossible.
function microsOf(record: Record<string, unknown>): Micronutrients | null {
  const micros: MicronutrientAmounts = {};
  for (const key of MICRONUTRIENT_KEYS) {
    const value = record[MICRONUTRIENT_FIELDS[key]];
    if (value === undefined || value === null) {
      micros[key] = null;
    } else if (isAmount(value)) {
      micros[key] = value;
    } else {
      return null;
    }
  }
  return new Micronutrients(micros);
}

function toNutrition({ calories, protein, carbs, fat }: Macros, micros: Micronutrients): Nutrition {
  return new Nutrition(Math.round(calories), protein, carbs, fat, micros);
}

function isAmount(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isWorthRetrying(attempt: Attempt): boolean {
  if (attempt.kind === 'timedOut' || attempt.kind === 'unreachable') {
    return true;
  }
  return attempt.kind === 'rejected' && (attempt.status === 429 || attempt.status >= 500);
}

function pause(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
