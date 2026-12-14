import { test, expect } from 'vitest';
import { coverage, calculate, prices, changes } from './model';
test('all rotations retain 28 services and only Sunday lunch changes', () => {
  const a = calculate(0, prices);
  expect(a).toHaveLength(28);
  for (const week of [1, 2]) {
    const b = calculate(week, prices);
    expect(b.filter((x, i) => x.title !== a[i].title)).toEqual([b[25]]);
  }
});
test('all sample edits are equal weight and affordable without losing protein or fibre', () => {
  const a = calculate(0, prices),
    b = calculate(0, prices, true);
  for (const key of Object.keys(changes)) {
    const i = +key;
    expect(b[i].grams).toBe(a[i].grams);
    expect(b[i].cost).toBeLessThan(a[i].cost);
    expect(b[i].protein).toBeGreaterThanOrEqual(a[i].protein);
    expect(b[i].fibre).toBeGreaterThanOrEqual(a[i].fibre);
  }
});

test('produce excludes potato, handles all Sunday rotations and guava swaps', () => {
  for (const [i, veg] of [1815, 1825, 1790].entries()) {
    const base = coverage(calculate(i, prices)),
      alt = coverage(calculate(i, prices, true));
    expect(base).toMatchObject({ veg, fruit: 100 });
    expect(alt).toMatchObject({ veg, fruit: 205 });
    expect(base.produce).toBeCloseTo((veg + 100) / 35);
    expect(alt.produce).toBeCloseTo(base.produce + 3);
  }
});
test('price changes leave nutrition unchanged for a fixed menu', () => {
  const base = coverage(calculate(0, prices));
  const higher = coverage(calculate(0, { ...prices, Rice: 500 }));
  expect(base.nutrition).toBeCloseTo(85.66726, 4);
  expect(base.budget).toBeCloseTo(93.03955, 4);
  expect(higher.budget).toBeLessThan(base.budget!);
  expect(higher.nutrition).toBe(base.nutrition);
  expect(coverage(calculate(0, prices).slice(0, 4)).veg).toBe(175);
});
