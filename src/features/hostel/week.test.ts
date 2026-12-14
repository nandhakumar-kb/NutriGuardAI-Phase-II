import { expect, test } from 'vitest';
import { balance, batches, compare, issues, review, start } from './week';
test('equal mass and same prices for 700 lunches', () => {
  const w = start(true),
    r = compare(w)!;
  expect(r.before.weekly).toBeCloseTo(9590);
  expect(r.after.weekly).toBeCloseTo(8470);
  expect(r.after.score).toBeCloseTo((40 * 12) / 12.1 + (30 * 16.7) / 18 + (30 * 7.7) / 8);
  r.current.forEach((p, d) => expect(p.weight).toBe(r.proposed[d].weight));
  expect(r.after.protein).toBeLessThan(r.before.protein);
});
test('fixed crops stay fixed', () => {
  const w = start(true);
  w.crops[2].group = 'Fixed';
  const r = compare(w)!;
  expect(r.before).toEqual(r.after);
});
test('blank, impossible yield, unknown price and zero differ', () => {
  const w = start(true);
  expect(compare(start(false))).toBeNull();
  w.crops[0].price = null;
  expect(compare(w)).toBeNull();
  w.crops[0].price = 0;
  expect(compare(w)).toBeTruthy();
  w.crops[0].yieldPct = 0;
  expect(compare(w)).toBeNull();
});
test('kitchen capacity includes last batch', () => {
  const w = start(true);
  w.runs = 2;
  expect(issues(w).length).toBe(1);
  expect(batches(100, 40)).toEqual({ full: 2, last: 20 });
});
test('receipts never added to booked amounts', () => {
  const w = start(true),
    r = compare(w)!;
  const a = balance(w.crops[3], r.proposed, 3, 100, 60, null);
  expect(a.need).toBeCloseTo(56 / 0.9 - 4);
  expect(a.bookingGap).toBeCloseTo(-1.77778);
  expect(a.deliveryGap).toBeNull();
  expect(balance(w.crops[3], r.proposed, 3, 100, 60, 55).deliveryGap).toBeCloseTo(3.2222);
});
test('stock excess survives zero bookings', () => {
  const w = start(true);
  expect(balance(w.crops[2], compare(w)!.proposed, 2, 100, 0, 0).bookingGap).toBe(-2);
});
test('no imputation of waste or servings', () => {
  const r = { cooked: 100, served: 95, short: 2, left: 1, plate: 0.9 };
  expect(review([r])?.grams).toBe(20);
  expect(review([{ ...r, left: null }])).toBeNull();
  expect(review([{ ...r, served: 101 }])).toBeNull();
  expect(review([{ ...r, served: 0 }])?.grams).toBeNull();
});

test('a higher score cannot override the optional price limit', () => {
  const w = start(true);
  w.crops[3].price = 60.84;
  const original = compare(w)!;
  expect(original.after.weekly - original.before.weekly).toBeCloseTo(177.6);
  w.noIncrease = true;
  const guarded = compare(w)!;
  expect(guarded.after).toEqual(guarded.before);
});
test('price limit still allows cheaper substitutions', () => {
  const w = start(true);
  w.noIncrease = true;
  expect(compare(w)!.after.weekly).toBeCloseTo(8470);
});
test('keep unserved food and plate returns distinct', () => {
  const d = { cooked: 10, served: 8, left: 1, plate: 0.4, short: 0 };
  expect(review([d, { ...d, served: 6 }])).toMatchObject({ leftovers: 2, returns: 0.8, grams: 200 });
});
