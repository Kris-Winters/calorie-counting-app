import type { ItemDraft } from '@/domain/shared/ItemDraft';

export interface NutritionEstimator {
  estimate(description: string): Promise<readonly ItemDraft[]>;
}
