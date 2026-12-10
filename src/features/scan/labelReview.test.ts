import { describe, expect, it } from 'vitest';
import { createLabelDraft, createVerifiedLabelProduct, validateLabelDraft } from './labelReview';

const fixture = {
  name: 'Test label',
  category: 'Model guessed category',
  nova: 1,
  ingredients: ['Whole oats', 'Cocoa (A, B)'],
  nutrition: { calories: 100, protein: 2, totalSugar: 3, saturatedFat: 1, transFat: 0, sodium: 20 },
};

describe('Phase II label review', () => {
  it('does not trust guessed category, inferred basis or unconfirmed inputs', () => {
    const draft = createLabelDraft('photo', fixture);
    expect(draft.category).toBe('');
    expect(draft.basis).toBe('');
    expect(createVerifiedLabelProduct({ ...draft, category: 'Biscuits', basis: '100g' })).toBeNull();
  });
  it('normalizes a verified mass-based serving, retains a declared zero, and leaves classification to the existing scorer', () => {
    const draft = createLabelDraft('photo', fixture);
    const product = createVerifiedLabelProduct({ ...draft, category: 'Biscuits', basis: 'serving', servingGrams: '25', confirmed: true, ingredientCoverage: 'complete' as const });
    expect(product?.nutrition).toEqual({ calories: 400, protein: 8, totalSugars: 12, saturatedFat: 4, transFat: 0, sodium: 80 });
    expect(product?.ingredients).toEqual(['Whole oats', 'Cocoa (A, B)']);
    expect(product).not.toHaveProperty('nova');
    expect(product).not.toHaveProperty('imageUrl');
  });
  it('blocks missing mandatory ingredients or sugar rather than substituting zero', () => {
    const draft = createLabelDraft('photo', { ...fixture, ingredients: [], nutrition: { ...fixture.nutrition, totalSugar: null } });
    expect(draft.nutrients.totalSugars).toBe('');
    const review = { ...draft, category: 'Biscuits', basis: '100g' as const, confirmed: true, ingredientCoverage: 'complete' as const };
    expect(validateLabelDraft(review).issues).toEqual(expect.arrayContaining(['complete ingredient list', 'Total sugars']));
    expect(createVerifiedLabelProduct(review)).toBeNull();
  });
  it('requires a supported unit basis and does not coerce ambiguous quantities', () => {
    const draft = createLabelDraft('photo', { ...fixture, nutrition: { ...fixture.nutrition, transFat: '<0.1', protein: ' ' } });
    expect(draft.nutrients.transFat).toBe('');
    expect(draft.nutrients.protein).toBe('');
    expect(validateLabelDraft({ ...draft, basis: 'unsupported' }).issues).toContain('supported label basis');
  });
});
