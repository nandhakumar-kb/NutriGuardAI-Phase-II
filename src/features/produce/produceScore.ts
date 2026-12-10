export const goals = {
  fibre: { label: 'Fibre', unit: 'g', reference: 6, nutrientId: 1079 },
  vitaminC: { label: 'Vitamin C', unit: 'mg', reference: 100, nutrientId: 1162 },
} as const;

export type ProduceGoal = keyof typeof goals;
export type ProduceKind = 'Fruit' | 'Vegetable';

export interface ProduceFood {
  id: number;
  name: string;
  description: string;
  kind: ProduceKind;
  basis: 'raw-100g';
  fibre: number | null;
  vitaminC: number | null;
  carbohydrates?: number | null;
  totalSugars?: number | null;
  comparisonSource?: string;
}

export const foodSource = (id: number) =>
  `https://fdc.nal.usda.gov/food-details/${id}/nutrients`;

export function getProduceFit(food: ProduceFood, goal: ProduceGoal) {
  const amount = food[goal];
  if (food.basis !== 'raw-100g' || !Number.isSafeInteger(food.id) || food.id <= 0 ||
    typeof amount !== 'number' || !Number.isFinite(amount) || amount < 0) return null;
  const reference = goals[goal].reference;
  return { amount, reference, score: Math.min(100, Math.round(amount / reference * 100)) };
}

export function getPortionAmount(amount: number, portionGrams: number) {
  if (!Number.isFinite(amount) || amount < 0 || !Number.isFinite(portionGrams) ||
    portionGrams < 1 || portionGrams > 1000) return null;
  return amount * portionGrams / 100;
}

export const comparisonNutrients = [
  { key: 'carbohydrates', label: 'Carbohydrates' },
  { key: 'totalSugars', label: 'Total sugars' },
  { key: 'fibre', label: 'Fibre' },
] as const;

export function getComparisonAmounts(food: ProduceFood, nutrient: typeof comparisonNutrients[number]['key'], portionGrams: number) {
  const amount = food[nutrient];
  if (food.basis !== 'raw-100g' || (nutrient !== 'fibre' && !food.comparisonSource) ||
      typeof amount !== 'number' || !Number.isFinite(amount) || amount < 0) {
    return { per100g: null, portion: null };
  }
  return { per100g: amount, portion: getPortionAmount(amount, portionGrams) };
}
