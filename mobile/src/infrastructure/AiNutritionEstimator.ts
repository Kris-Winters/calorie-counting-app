import { ItemDraft } from '@/domain/shared/ItemDraft';
import {
  MICRONUTRIENT_KEYS,
  type MicronutrientAmounts,
  type MicronutrientKey,
  Micronutrients,
} from '@/domain/shared/Micronutrients';
import { Nutrition } from '@/domain/shared/Nutrition';
import type { NutritionEstimator } from '@/domain/meal/NutritionEstimator';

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
    if (this.apiKey === null) {
      throw new Error(
        'The AI is not set up: add your Claude API key as EXPO_PUBLIC_ANTHROPIC_API_KEY in mobile/.env and restart Expo.',
      );
    }
    const text = description.trim();
    if (text === '') {
      return [];
    }
    const message = await this.ask(this.apiKey, text);
    return this.toDrafts(message);
  }

  private async ask(apiKey: string, description: string): Promise<unknown> {
    const body = JSON.stringify({
      model: MODEL,
      max_tokens: MAX_TOKENS,
      system: INSTRUCTIONS,
      messages: [{ role: 'user', content: description }],
      output_config: {
        effort: 'low',
        format: { type: 'json_schema', schema: ANSWER_SCHEMA },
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

  private toDrafts(message: unknown): ItemDraft[] {
    const stopReason = isRecord(message) ? message.stop_reason : undefined;
    if (stopReason === 'refusal') {
      throw new Error('The AI declined to estimate this meal; try describing it differently.');
    }
    if (stopReason === 'max_tokens' || stopReason === 'model_context_window_exceeded') {
      throw new Error('The AI’s answer was cut off; try a shorter description.');
    }
    const unreadable = new Error('The AI’s answer could not be read; try again.');
    if (stopReason !== 'end_turn' || !isRecord(message) || !Array.isArray(message.content)) {
      throw unreadable;
    }
    const json = message.content
      .map((block) =>
        isRecord(block) && block.type === 'text' && typeof block.text === 'string' ? block.text : '',
      )
      .join('');
    let answer: unknown;
    try {
      answer = JSON.parse(json);
    } catch {
      throw unreadable;
    }
    if (!isRecord(answer) || !Array.isArray(answer.items)) {
      throw unreadable;
    }
    return answer.items.map((item) => this.toDraft(item));
  }

  private toDraft(item: unknown): ItemDraft {
    if (!isRecord(item) || typeof item.name !== 'string' || item.name.trim() === '') {
      throw new Error('The AI gave an item without a name; try again.');
    }
    const { name, calories, protein, carbs, fat } = item;
    const values = [calories, protein, carbs, fat];
    if (!values.every((value) => typeof value === 'number' && Number.isFinite(value) && value >= 0)) {
      throw new Error(`The AI gave impossible numbers for "${name.trim()}"; try again.`);
    }
    const [kcal, grams, carbGrams, fatGrams] = values as number[];
    const micros: MicronutrientAmounts = {};
    for (const key of MICRONUTRIENT_KEYS) {
      const value = item[MICRONUTRIENT_FIELDS[key]];
      if (value === undefined || value === null) {
        micros[key] = null;
      } else if (typeof value === 'number' && Number.isFinite(value) && value >= 0) {
        micros[key] = value;
      } else {
        throw new Error(`The AI gave impossible numbers for "${name.trim()}"; try again.`);
      }
    }
    return new ItemDraft(
      name,
      new Nutrition(Math.round(kcal), grams, carbGrams, fatGrams, new Micronutrients(micros)),
    );
  }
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
