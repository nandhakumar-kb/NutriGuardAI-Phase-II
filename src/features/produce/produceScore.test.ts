import { describe, expect, it } from 'vitest';
import { produceFoods } from './foodData';
import { foodSource, getPortionAmount, getProduceFit } from './produceScore';

const pear = produceFoods.find(food => food.id === 169118)!;
const orange = produceFoods.find(food => food.id === 169097)!;

describe('produce goal fit', () => {
  it('uses traceable raw USDA data, unique IDs and both nutrients', () => {
    expect(produceFoods).toHaveLength(11);
    expect(new Set(produceFoods.map(food => food.id)).size).toBe(produceFoods.length);
    for (const food of produceFoods) {
      expect(food.description.toLowerCase()).toContain('raw');
      expect(getProduceFit(food, 'fibre')).not.toBeNull();
      expect(getProduceFit(food, 'vitaminC')).not.toBeNull();
      expect(foodSource(food.id)).toBe(`https://fdc.nal.usda.gov/food-details/${food.id}/nutrients`);
    }
  });

  it('changes the preference ordering and explains the amount', () => {
    expect(getProduceFit(pear, 'fibre')?.score).toBe(52);
    expect(getProduceFit(orange, 'fibre')?.score).toBe(40);
    expect(getProduceFit(pear, 'vitaminC')?.score).toBe(4);
    expect(getProduceFit(orange, 'vitaminC')).toEqual({ amount: 53.2, reference: 100, score: 53 });
  });

  it('caps one goal score at 100 without altering the source nutrient amount', () => {
    const guava = produceFoods.find(food => food.id === 173044)!;
    expect(getProduceFit(guava, 'vitaminC')).toEqual({ amount: 228, reference: 100, score: 100 });
  });

  it('does not convert missing or invalid data into a zero score', () => {
    expect(getProduceFit({ ...pear, fibre: null }, 'fibre')).toBeNull();
    expect(getProduceFit({ ...pear, fibre: -1 }, 'fibre')).toBeNull();
    expect(getProduceFit({ ...pear, fibre: Number.NaN }, 'fibre')).toBeNull();
    expect(getProduceFit({ ...pear, id: 0 }, 'fibre')).toBeNull();
    expect(getProduceFit({ ...pear, fibre: 0 }, 'fibre')?.score).toBe(0);
  });

  it('changes the portion amount, not the standardized score', () => {
    expect(getPortionAmount(53.2, 50)).toBeCloseTo(26.6);
    expect(getPortionAmount(53.2, 150)).toBeCloseTo(79.8);
    expect(getPortionAmount(53.2, 0)).toBeNull();
    expect(getPortionAmount(53.2, 2000)).toBeNull();
    expect(getProduceFit(orange, 'vitaminC')?.score).toBe(53);
  });
});

it('explains apple and guava on the same raw 100 g fibre basis', () => {
  const apple = produceFoods.find(f => f.id === 171688)!;
  const guava = produceFoods.find(f => f.id === 173044)!;
  expect(getProduceFit(apple, 'fibre')).toEqual({amount: 2.4, reference: 6, score: 40});
  expect(getProduceFit(guava, 'fibre')?.score).toBe(90);
  expect(getProduceFit(guava, 'vitaminC')?.score).toBe(100);
});
