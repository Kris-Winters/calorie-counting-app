import { ProductService } from '@/application/ProductService';
import { OpenFoodFactsProductLookup } from '@/infrastructure/OpenFoodFactsProductLookup';
import { nutritionEstimator } from '@/setup/nutrition-estimator';
import { productRepository } from '@/setup/repositories';

export const productService = new ProductService(
  productRepository,
  new OpenFoodFactsProductLookup(),
  nutritionEstimator,
);
