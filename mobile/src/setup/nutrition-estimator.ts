import { AiNutritionEstimator } from '@/infrastructure/AiNutritionEstimator';

export const nutritionEstimator = new AiNutritionEstimator(process.env.EXPO_PUBLIC_ANTHROPIC_API_KEY);
