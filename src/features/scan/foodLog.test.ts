import { describe, it, expect } from 'vitest';
import { produceFoods } from '../produce/foodData';
import { makeFoodLogEntry, makeProduceLogEntry, summarizeFoodLog } from './foodLog';
import type { LabelComparisonSnapshot } from './labelReview';

const label: LabelComparisonSnapshot = {
  name: 'Checked oats', source: 'manual', basis: '100g', originalGrams: 100,
  rows: [
    { key: 'carbohydrates', label: 'Carbohydrates', declared: 40, per100g: 40 },
    { key: 'totalSugars', label: 'Total sugars', declared: 0, per100g: 0 },
    { key: 'fiber', label: 'Fibre', declared: null, per100g: null },
  ],
};

describe('session food log from checked packages', () => {
  it('scales the checked values and preserves zero and missing values', () => {
    expect(makeFoodLogEntry(label, '25')?.rows.map(row => row.grams)).toEqual([10, 0, null]);
  });
  it('rejects absent, invalid or out-of-range mass', () => {
    for (const amount of ['', '0', '2mL', '-5', '1001']) expect(makeFoodLogEntry(label, amount)).toBeNull();
  });
  it('reports partially covered amounts, true zero, and entirely missing amounts separately', () => {
    const second = { ...label, rows: label.rows.map(row => row.key === 'carbohydrates'
      ? { ...row, declared: null, per100g: null } : row) };
    const a = makeFoodLogEntry(label, '25')!;
    const b = makeFoodLogEntry(second, '50')!;
    expect(summarizeFoodLog([a,b]).map(({total,knownCount,entryCount,partial}) => [total,knownCount,entryCount,partial]))
      .toEqual([[10,1,2,true],[0,2,2,false],[null,0,2,false]]);
    expect(summarizeFoodLog([]).every(row => row.total === null && row.entryCount === 0)).toBe(true);
  });
  it('adds known amounts when all portions have data for the nutrient', () => {
    const a = makeFoodLogEntry(label, '25')!;
    const b = makeFoodLogEntry(label, '50')!;
    expect(summarizeFoodLog([a,b])[0]).toMatchObject({total:30, knownCount:2, partial:false});
  });
});

describe('session food log from fresh fruit', () => {
  it('scales known USDA values and leaves unavailable values unfilled', () => {
    const pear=produceFoods.find(food=>food.id===169118)!;
    const banana=produceFoods.find(food=>food.id===173944)!;
    const portion=makeProduceLogEntry(pear,'80')!;
    expect(portion.source).toBe('produce');
    expect(portion.rows.find(row=>row.key==='fiber')?.grams).toBeCloseTo(2.48);
    const bananaPortion=makeProduceLogEntry(banana,'100')!;
    expect(bananaPortion.rows.find(row=>row.key==='totalSugars')?.grams).toBeNull();
    expect(summarizeFoodLog([portion,bananaPortion]).find(row=>row.key==='totalSugars')).toMatchObject({total:7.8,partial:true});
  });
});
