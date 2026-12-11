import {
  createLabelComparisonSnapshot, createLabelDraft, createVerifiedLabelProduct, validateLabelDraft,
} from '@/features/scan/labelReview';

export type DemoLabel = 'a' | 'b' | 'cropped';

export function loadDemoLabel(kind: DemoLabel, checked = false) {
  const b = kind === 'b';
  const cropped = kind === 'cropped';
  return {
    ...createLabelDraft('manual', {
      name: b ? 'Sample B · cocoa biscuit' : 'Sample A · oat biscuit',
      ingredients: cropped ? 'Whole oats, wheat flour' : b ? 'Wheat flour, cocoa, sugar, sunflower oil' : 'Whole oats, wheat flour, sugar, sunflower oil',
      nutrition: {
        calories: b ? 220 : 130, protein: b ? 4 : 2, totalSugars: b ? 4 : 3,
        saturatedFat: b ? 1.5 : 1, transFat: 0, sodium: b ? 125 : 60,
        carbohydrates: b ? 29 : 18, fiber: b ? undefined : 1.5,
      },
    }),
    category: 'Biscuits',
    basis: 'serving' as const,
    servingGrams: b ? '50' : '30',
    ingredientCoverage: cropped ? 'incomplete' as const : 'complete' as const,
    confirmed: checked,
  };
}

export function evaluateDemoLabel(kind: DemoLabel, checked: boolean) {
  const draft = loadDemoLabel(kind, checked);
  return {
    issues: validateLabelDraft(draft).issues,
    product: createVerifiedLabelProduct(draft),
    comparison: createLabelComparisonSnapshot(draft),
  };
}
