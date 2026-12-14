import { test, expect } from 'vitest';
import { calculate, prices, changes } from './model';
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
