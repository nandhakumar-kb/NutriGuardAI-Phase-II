import { estimateDemand } from '../features/hostel/hostelModel';
import { valid, type Value } from '../features/hostel/week';

export const meals = ['Breakfast', 'Lunch', 'Snack', 'Dinner'] as const;
export const weekdays = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
export type ForecastInput = {
  confirmed: Value;
  previous: Value[];
  away: Value;
  guests: Value;
  buffer: Value;
  capacity: Value;
};
export function forecast(f: ForecastInput) {
  const whole = (n: Value) => valid(n, 0, 100000) && Number.isInteger(n);
  if (
    !whole(f.confirmed) ||
    !whole(f.away) ||
    !whole(f.guests) ||
    !whole(f.capacity) ||
    !f.capacity ||
    !valid(f.buffer, 0, 100) ||
    f.previous.some((x) => x !== null && !whole(x))
  )
    return null;
  const past = estimateDemand({
    ...f,
    capacity: f.capacity,
    confirmed: 0,
    buffer: 0,
  }).median;
  // Leave is removed from historical demand only. Confirmations already exclude absences.
  const basis =
    Math.max(f.confirmed!, Math.max(0, (past ?? 0) - f.away!)) + f.guests!;
  if (!basis) return null;
  return {
    ...estimateDemand({
      capacity: f.capacity,
      confirmed: basis,
      previous: [],
      buffer: f.buffer,
    }),
    past,
  };
}
export type Material = {
  name: string;
  price: Value;
  yieldPct: Value;
  stock: Value;
  kcal: Value;
  protein: Value;
  fibre: Value;
};
export type Part = { item: number; g: Value };
export type Recipe = { dish: string; parts: Part[] };
export function plate(r: Recipe, materials: Material[]) {
  if (
    !r.dish.trim() ||
    !r.parts.length ||
    new Set(r.parts.map((x) => x.item)).size !== r.parts.length
  )
    return null;
  let cost = 0,
    kcal = 0,
    protein = 0,
    fibre = 0,
    grams = 0;
  for (const { item, g } of r.parts) {
    const m = materials[item];
    if (
      !m ||
      !m.name.trim() ||
      !valid(g, 0.1, 5000) ||
      !valid(m.yieldPct, 0.01, 100) ||
      !valid(m.price) ||
      !valid(m.stock) ||
      !valid(m.kcal, 0, 1000) ||
      !valid(m.protein, 0, 100) ||
      !valid(m.fibre, 0, 100)
    )
      return null;
    grams += g;
    cost += (g * m.price) / (10 * m.yieldPct);
    kcal += (g * m.kcal) / 100;
    protein += (g * m.protein) / 100;
    fibre += (g * m.fibre) / 100;
  }
  return { grams, cost, kcal, protein, fibre };
}

import type { Need, Entry, Vote } from './contract';
export type Service = ForecastInput &
  Recipe & {
    batch: Value;
    swap: string;
    budget: Value;
    proteinGoal: Value;
    fibreGoal: Value;
  };
/** Same planning rubric as the lunch planner. Optional targets are specific to this service. */
export function scoreParts(
  service: Service,
  dish: NonNullable<ReturnType<typeof plate>>,
) {
  const { budget, proteinGoal, fibreGoal } = service;
  if (
    !valid(budget, 0.01) ||
    !valid(proteinGoal, 0.01) ||
    !valid(fibreGoal, 0.01)
  )
    return null;
  const cost = 40 * (dish.cost === 0 ? 1 : Math.min(1, budget / dish.cost));
  const protein = 30 * Math.min(1, dish.protein / proteinGoal);
  const fibre = 30 * Math.min(1, dish.fibre / fibreGoal);
  return { cost, protein, fibre, total: cost + protein + fibre };
}
export function menuScore(
  service: Service,
  dish: NonNullable<ReturnType<typeof plate>>,
) {
  return scoreParts(service, dish)?.total ?? null;
}
export function weekScore(
  services: Service[],
  list: ReturnType<typeof analyse>[],
  side: 'before' | 'after',
) {
  if (services.length !== 28 || list.length !== services.length) return null;
  let count = 0,
    total = 0,
    cost = 0,
    protein = 0,
    fibre = 0,
    over = 0;
  for (const [i, a] of list.entries()) {
    if (!a || a.counts.overflow) return null;
    const parts = scoreParts(services[i], a[side]);
    if (!parts) return null;
    const n = a.counts.planned;
    count += n;
    total += parts.total * n;
    cost += parts.cost * n;
    protein += parts.protein * n;
    fibre += parts.fibre * n;
    if (a[side].cost > services[i].budget! + 1e-9) over++;
  }
  return count
    ? {
        total: total / count,
        cost: cost / count,
        protein: protein / count,
        fibre: fibre / count,
        over,
      }
    : null;
}
export type Draft = {
  monday: string;
  source: string;
  asOf: string;
  materials: Material[];
  services: Service[];
};
export function dateOf(monday: string, index: number) {
  const d = new Date(monday);
  if (d.getUTCDay() !== 1) return '';
  d.setUTCDate(d.getUTCDate() + Math.floor(index / 4));
  return d.toISOString().slice(0, 10);
}
export function attendance(rows: Entry<'vote'>[], date: string, meal: string) {
  const votes = new Map<string, Vote>();
  for (const e of rows)
    if (e.data.date === date && e.data.meal === meal)
      votes.set(e.actor, e.data);
  const registered = Array.from(votes.values());
  return {
    yes: registered.filter((v) => v.attend).length,
    no: registered.filter((v) => !v.attend).length,
    preferences: registered
      .filter((v) => v.attend)
      .map((v) => v.preference.trim())
      .filter(Boolean),
  };
}
export function needs(
  r: Recipe,
  materials: Material[],
  servings: number,
): Need[] {
  if (!plate(r, materials) || !Number.isInteger(servings) || servings <= 0)
    throw Error('Incomplete service');
  return r.parts.map(({ item, g }) => {
    const { name, yieldPct, stock, price } = materials[item];
    const gross = (servings * g!) / (10 * yieldPct!);
    return {
      crop: name.trim(),
      grams: g!,
      yieldPct: yieldPct!,
      stock: stock!,
      price: price!,
      kg: Math.max(
        0,
        Math.ceil(Number((gross - stock!).toFixed(9)) * 1000) / 1000,
      ),
    };
  });
}
// An optional swap key is a list of manager-approved alternatives within the same recipe.
export function analyse(
  s: Service,
  materials: Material[],
  votes: ReturnType<typeof attendance>,
) {
  const before = plate(s, materials);
  if (
    !before ||
    !valid(s.confirmed) ||
    !valid(s.away) ||
    !valid(s.batch, 1) ||
    !Number.isInteger(s.batch)
  )
    return null;
  const counts = forecast({
    ...s,
    confirmed: s.confirmed + votes.yes,
    away: s.away + votes.no,
  });
  if (!counts) return null;
  let after = before,
    parts = s.parts,
    suggestion = s.dish;
  // Only the first ingredient may be replaced. The remaining recipe and mass stay fixed.
  const choices = s.swap
    .split(',')
    .map((name) => name.trim().toLowerCase())
    .filter(Boolean);
  for (const [i, m] of materials.entries()) {
    if (
      !choices.includes(m.name.trim().toLowerCase()) ||
      s.parts.some((part) => part.item === i)
    )
      continue;
    const next = [{ ...s.parts[0], item: i }, ...s.parts.slice(1)];
    const option = plate({ ...s, parts: next }, materials);
    if (
      option &&
      option.cost < after.cost - 1e-9 &&
      option.protein >= before.protein &&
      option.fibre >= before.fibre
    ) {
      after = option;
      parts = next;
      suggestion =
        s.dish +
        ' (' +
        m.name +
        ' for ' +
        materials[s.parts[0].item].name +
        ')';
    }
  }
  return { counts, before, after, parts, suggestion };
}
export function startWeek(sample: boolean): Draft {
  const materials: Material[] = [];
  function item(
    name: string,
    price: number,
    yieldPct: number,
    stock: number,
    kcal: number,
    protein: number,
    fibre: number,
  ) {
    materials.push({ name, price, yieldPct, stock, kcal, protein, fibre });
  }
  if (sample) {
    item('Tomato', 30, 90, 0, 18, 0.9, 1.2);
    item('Rice', 50, 100, 100, 360, 7, 1);
    item('Dal', 110, 100, 50, 340, 24, 11);
    item('Beans', 60, 80, 0, 30, 2, 3);
    item('Carrot', 36, 90, 0, 40, 1, 3);
    item('Peas', 44, 90, 0, 81, 5, 5);
    item('Banana', 30, 70, 0, 89, 1, 2.6);
    item('Guava', 60, 95, 0, 68, 2.6, 5.4);
    item('Millet', 60, 100, 0, 350, 10, 7);
  } else
    materials.push({
      name: '',
      price: null,
      yieldPct: null,
      stock: null,
      kcal: null,
      protein: null,
      fibre: null,
    });
  const services: Array<Service> = Array.from({ length: 28 }, (_, idx) => {
    const odd = Math.floor(idx / 4) % 2 === 1;
    const common = {
      confirmed: sample ? 960 : 0,
      previous: sample ? [1010, 1040, 1070] : [null, null, null],
      away: 0,
      guests: 0,
      buffer: sample ? 5 : 0,
      capacity: sample ? 1200 : null,
      batch: sample ? 300 : null,
      swap: '',
      budget: sample ? [9, 12, 6, 12][idx % 4] : null,
      proteinGoal: sample ? [10, 18, 2, 15][idx % 4] : null,
      fibreGoal: sample ? [5, 8, 3, 8][idx % 4] : null,
    };
    if (!sample) return { ...common, dish: '', parts: [{ item: 0, g: null }] };
    function recipe(dish: string, items: number[][], swap = '') {
      return {
        ...common,
        dish,
        parts: items.map(([item, g]) => ({ item, g })),
        swap,
      };
    }
    switch (idx % 4) {
      case 0:
        return odd
          ? recipe('Millet pongal', [
              [8, 70],
              [2, 25],
            ])
          : recipe('Rice pongal', [
              [1, 70],
              [2, 25],
            ]);
      case 1:
        return odd
          ? recipe('Tomato rice and dal', [
              [0, 30],
              [1, 90],
              [2, 40],
            ])
          : recipe(
              'Rice and dal',
              [
                [3, 80],
                [1, 90],
                [2, 40],
              ],
              'Peas',
            );
      case 2:
        return odd ? recipe('Guava', [[7, 100]]) : recipe('Banana', [[6, 100]]);
      default:
        return odd
          ? recipe(
              'Vegetable millet',
              [
                [4, 60],
                [8, 70],
                [2, 30],
              ],
              'Peas',
            )
          : recipe('Pea rice', [
              [5, 60],
              [1, 70],
              [2, 30],
            ]);
    }
  });
  return {
    monday: sample ? '2026-12-14' : '',
    source: sample ? 'Illustrative mess recipes • all values fictional' : '',
    asOf: sample ? '2026-12-12' : '',
    materials,
    services,
  };
}
export function weeklySummary(list: ReturnType<typeof analyse>[]) {
  if (!list.length || list.some((x) => !x || x.counts.overflow)) return null;
  const ready = list.filter((x) => x !== null);
  const servings = ready.reduce((sum, x) => sum + x.counts.planned, 0);
  const summary = (key: 'before' | 'after') => {
    const total = (k: keyof NonNullable<ReturnType<typeof plate>>) =>
      ready.reduce((sum, x) => sum + x[key][k] * x.counts.planned, 0);
    return {
      cost: total('cost') / servings,
      weekly: total('cost'),
      grams: total('grams') / servings,
      kcal: total('kcal') / servings,
      protein: total('protein') / servings,
      fibre: total('fibre') / servings,
    };
  };
  return { servings, before: summary('before'), after: summary('after') };
}

// Scale the recipe comparison without creating attendance, capacity or order records.
export function scaleWeek(
  list: ReturnType<typeof analyse>[],
  students: number,
  attendancePct: number,
  buffer: number,
) {
  if (
    list.length !== 28 ||
    !Number.isInteger(students) ||
    students < 1 ||
    students > 100000 ||
    !valid(attendancePct, 1, 100) ||
    !valid(buffer, 0, 100) ||
    list.some((a) => !a)
  )
    return null;
  const expected = Math.ceil((students * attendancePct) / 100);
  const planned = Math.ceil((expected * (100 + buffer)) / 100);
  const total = (side: 'before' | 'after') =>
    list.reduce((sum, a) => sum + a![side].cost * planned, 0);
  return { expected, planned, before: total('before'), after: total('after') };
}

// The sample catalogue uses banana at index 6 and guava at 7.
// Keep custom recipes, attendance, targets and serving sizes intact.
export function fruitSnacks(services: Service[], mode: 'guava' | 'mixed') {
  return services.map((s, i) => {
    const part = s.parts[0];
    if (
      i % 4 !== 2 ||
      s.swap ||
      s.parts.length !== 1 ||
      part.g !== 100 ||
      !(
        (s.dish === 'Banana' && part.item === 6) ||
        (s.dish === 'Guava' && part.item === 7)
      )
    )
      return s;
    const guava = mode === 'guava' || Math.floor(i / 4) % 2 === 1;
    return {
      ...s,
      dish: guava ? 'Guava' : 'Banana',
      parts: [{ item: guava ? 7 : 6, g: 100 }],
    };
  });
}
