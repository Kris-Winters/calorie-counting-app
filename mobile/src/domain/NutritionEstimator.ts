import type { ItemDraft } from './ItemDraft';

export interface NutritionEstimator {
  estimate(description: string): Promise<readonly ItemDraft[]>;
}
