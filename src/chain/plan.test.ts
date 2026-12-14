import { test, expect } from 'vitest';
import {
  analyse,
  attendance,
  dateOf,
  forecast,
  needs,
  scoreParts,
  weekScore,
  fruitSnacks,
  scaleWeek,
  startWeek,
  weeklySummary,
} from './plan';
const d = startWeek(true);
const lunch = d.services[5];
const none = attendance([], '', '');
test('Tuesday service scales edible portions and deducts only actual stock', () => {
  const a = analyse(lunch, d.materials, none)!;
  expect(a.counts).toMatchObject({ forecast: 1040, planned: 1092, past: 1040 });
  expect(needs(lunch, d.materials, 1092).map((n) => n.kg)).toEqual([
    36.4, 0, 0,
  ]);
  const materials = d.materials.map((m) => ({ ...m, stock: 1 }));
  expect(needs(lunch, materials, 1092)[0].kg).toBe(35.4);
  expect(needs(lunch, materials, 100)[0].kg).toBe(2.334);
});
test('week covers 28 services and keeps the same portion mass, prices and diners', () => {
  const days = d.services.map((s) => analyse(s, d.materials, none));
  const summary = weeklySummary(days)!;
  expect(summary.servings).toBe(28 * 1092);
  expect(summary.before.grams).toBeCloseTo(summary.after.grams);
  expect(summary.after.weekly).toBeLessThan(summary.before.weekly);
  expect(summary.after.protein).toBeGreaterThanOrEqual(summary.before.protein);
  expect(summary.after.fibre).toBeGreaterThanOrEqual(summary.before.fibre);
  expect(dateOf(d.monday, 5)).toBe('2026-12-15');
  expect(dateOf(d.monday, 27)).toBe('2026-12-20');
  expect(dateOf('2026-12-15', 0)).toBe('');
});
test('attendance counts the latest answer once per student and service', () => {
  const yes = {
    id: '1',
    actor: 'A',
    at: '2026-12-09',
    kind: 'vote' as const,
    data: {
      date: '2026-12-15',
      meal: 'Lunch',
      attend: true,
      preference: 'Dosa',
    },
  };
  const no = { ...yes, data: { ...yes.data, attend: false } };
  const result = attendance(
    [
      yes,
      no,
      { ...yes, actor: 'B' },
      { ...yes, actor: 'C', data: { ...yes.data, meal: 'Dinner' } },
    ],
    yes.data.date,
    'Lunch',
  );
  expect(result).toEqual({ yes: 1, no: 1, preferences: ['Dosa'] });
  expect(analyse(lunch, d.materials, result)?.counts.forecast).toBe(1039);
  expect(
    forecast({ ...lunch, confirmed: 1045, away: 500, guests: 2 })?.forecast,
  ).toBe(1047);
});
test('incomplete inputs block a total and excess demand remains visible', () => {
  expect(
    analyse(
      { ...lunch, parts: [lunch.parts[0], lunch.parts[0]] },
      d.materials,
      none,
    ),
  ).toBeNull();
  expect(analyse({ ...lunch, confirmed: null }, d.materials, none)).toBeNull();
  expect(
    analyse(
      lunch,
      d.materials.map((m) => ({ ...m, price: null })),
      none,
    ),
  ).toBeNull();
  expect(weeklySummary([null])).toBeNull();
  expect(forecast({ ...lunch, capacity: 1000 })?.overflow).toBe(92);
  expect(
    forecast({ ...lunch, previous: [null, null, null], confirmed: 0 }),
  ).toBeNull();
});

test('target gaps stay separate and a known zero price is affordable', () => {
  const { before } = analyse(lunch, d.materials, none)!;
  const x = scoreParts({ ...lunch, budget: null }, before);
  expect(x.cost).toBeNull();
  expect(x.nutrition).toBe(scoreParts(lunch, before).nutrition);
  expect(scoreParts(lunch, { cost: 24, protein: 9, fibre: 4 })).toEqual({
    cost: 50,
    protein: 50,
    fibre: 50,
    nutrition: 50,
  });
  expect(
    scoreParts({ ...lunch, fibreGoal: null }, { ...before, cost: 0 }),
  ).toMatchObject({ cost: 100, nutrition: null });
});
test('weekly scores weight planned servings and isolate missing prices', () => {
  const list = d.services.map((s) => analyse(s, d.materials, none));
  const base = weekScore(d.services, list, 'before')!;
  const alt = weekScore(d.services, list, 'after')!;
  expect(alt.over).toBe(7);
  expect(alt.nutrition).toBeCloseTo((alt.protein! + alt.fibre!) / 2);
  expect(
    weekScore(
      d.services.map((s) => ({ ...s, budget: null })),
      list,
      'after',
    ),
  ).toMatchObject({ cost: null, over: null, nutrition: alt.nutrition });
  expect(weekScore(d.services, list.slice(1), 'before')).toBeNull();
  list[0]!.counts.planned *= 2;
  const first = scoreParts(d.services[0], list[0]!.before);
  expect(weekScore(d.services, list, 'before')!.nutrition).toBeCloseTo(
    (28 * base.nutrition! + first.nutrition!) / 29,
    5,
  );
});
test('campus what-if scales all 28 services without changing published counts', () => {
  const list = d.services.map((s) => analyse(s, d.materials, none));
  const full = scaleWeek(list, 4000, 100, 0)!;
  expect(full.before).toBeCloseTo(959494.24, 2);
  expect(full.after).toBeCloseTo(926072.01, 2);
  expect(scaleWeek(list, 4000, 80, 5)?.planned).toBe(3360);
  expect(scaleWeek(list, 4000, 100, 5)?.planned).toBe(4200);
  expect(scaleWeek(list, 4000, 101, 0)).toBeNull();
  expect(list[0]!.counts.planned).toBe(1092);
});
test('daily guava is reversible on the sample rotation and preserves changed portions', () => {
  const snacks = fruitSnacks(d.services, 'guava');
  expect(snacks.filter((s) => s.dish === 'Guava')).toHaveLength(7);
  expect(fruitSnacks(snacks, 'mixed')).toEqual(d.services);
  snacks[2] = { ...snacks[2], parts: [{ item: 7, g: 120 }] };
  expect(fruitSnacks(snacks, 'mixed')[2]).toBe(snacks[2]);
});
