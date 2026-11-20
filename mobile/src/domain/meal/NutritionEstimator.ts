import type { Barcode } from '@/domain/product/Barcode';
import type { Product } from '@/domain/product/Product';
import type { ItemDraft } from '@/domain/shared/ItemDraft';

// The photo as the camera took it, never stored.
export type Image = {
  base64: string;
  mediaType: 'image/jpeg' | 'image/png' | 'image/gif' | 'image/webp';
};

export interface NutritionEstimator {
  estimate(description: string): Promise<readonly ItemDraft[]>;
  estimatePhoto(photo: Image, note: string): Promise<readonly ItemDraft[]>;
  readLabel(barcode: Barcode, photo: Image): Promise<Product>;
}
