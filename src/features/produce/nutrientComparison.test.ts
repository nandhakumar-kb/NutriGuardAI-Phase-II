import { describe, expect, it } from 'vitest';
import { produceFoods } from './foodData';
import { getComparisonAmounts } from './produceScore';

const pear = produceFoods.find(food => food.id === 169118)!;
const orange = produceFoods.find(food => food.id === 169097)!;
const banana = produceFoods.find(food => food.id === 173944)!;

describe('equal mass nutrient comparison', () => {
  it('compares carbohydrate, total sugars and fibre across one common portion', () => {
    expect(getComparisonAmounts(pear, 'carbohydrates', 50)).toEqual({ per100g: 15.23, portion: 7.615 });
    expect(getComparisonAmounts(orange, 'totalSugars', 200)).toEqual({ per100g: 9.35, portion: 18.7 });
    expect(getComparisonAmounts(pear, 'fibre', 50)).toEqual({ per100g: 3.1, portion: 1.55 });
  });
  it('does not treat absent or unsourced sugar as zero', () => {
    expect(getComparisonAmounts(banana, 'totalSugars', 100)).toEqual({ per100g: null, portion: null });
    expect(getComparisonAmounts({ ...banana, totalSugars: 0 }, 'totalSugars', 100).per100g).toBeNull();
    expect(getComparisonAmounts({ ...orange, totalSugars: 0 }, 'totalSugars', 100).per100g).toBe(0);
  });
  it('preserves the per-100g value when portion is invalid', () => {
    for (const amount of [0, 1001, Infinity, NaN]) {
      expect(getComparisonAmounts(orange, 'totalSugars', amount)).toEqual({ per100g: 9.35, portion: null });
    }
  });
});
