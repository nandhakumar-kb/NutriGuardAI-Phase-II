import { describe, expect, it } from 'vitest';
import { formatComparisonGrams, createLabelComparisonSnapshot, createLabelDraft, readComparisonPortion } from './labelReview';

function checked() {
  return {
    ...createLabelDraft('manual', { name: 'Test cereal', nutrition: {
      calories: 120, protein: 3, totalSugars: 0, saturatedFat: 1, transFat: 0, sodium: 40, carbohydrates: 12,
    } }),
    category: 'Muesli & Cereals', ingredients: 'Oats', confirmed: true, ingredientCoverage: 'complete' as const, basis: 'serving' as const, servingGrams: '30',
  };
}

describe('reviewed package label comparison', () => {
  it('preserves basis and distinguishes a declared zero from missing fibre', () => {
    const item = createLabelComparisonSnapshot(checked());
    expect(item?.originalGrams).toBe(30);
    expect(item?.rows.map(row => [row.declared, row.per100g])).toEqual([[12, 40], [0, 0], [null, null]]);
  });
  it('rejects unchecked, cropped and volume-based drafts', () => {
    const draft = checked();
    expect(createLabelComparisonSnapshot({ ...draft, confirmed: false })).toBeNull();
    expect(createLabelComparisonSnapshot({ ...draft, nutrients: { ...draft.nutrients, totalSugars: '' } })).toBeNull();
    expect(createLabelComparisonSnapshot({ ...draft, basis: 'unsupported' })).toBeNull();
  });
  it('does not display a tiny positive amount as zero', () => {
    expect(formatComparisonGrams(0)).toBe('0');
    expect(formatComparisonGrams(0.001)).toBe('<0.01');
    expect(formatComparisonGrams(0.01)).toBe('0.01');
  });
  it('validates numeric portions without coercing blanks or units', () => {
    expect(readComparisonPortion(' 30.5 ')).toBe(30.5);
    for (const value of ['', '0', '30mL', '1001', '1e2']) expect(readComparisonPortion(value)).toBeNull();
  });
});
