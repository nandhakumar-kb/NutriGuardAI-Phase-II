import {targetScores} from './targets';
// A single lunch basis. Prices are per purchased kg; nutrients per raw edible 100 g.
export type Value = number | null;
export type Crop = {
  name: string;
  group: string;
  grams: Value[];
  price: Value;
  yieldPct: Value;
  stock: Value;
  kcal: Value;
  protein: Value;
  fibre: Value;
};
export type Week = {
  noIncrease?: boolean;
  source: string;
  asOf: string;
  monday: string;
  people: Value;
  batch: Value;
  runs: Value;
  budget: Value;
  proteinGoal: Value;
  fibreGoal: Value;
  menu: string[];
  crops: Crop[];
};
export const labels = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
export function blank(): Crop {
  return {
    name: '',
    group: 'Fixed',
    grams: labels.map(() => null),
    price: null,
    yieldPct: null,
    stock: null,
    kcal: null,
    protein: null,
    fibre: null,
  };
}
export function start(sample: boolean): Week {
  const empty: Week = {
    source: '',
    asOf: '',
    monday: '',
    people: null,
    batch: null,
    runs: null,
    budget: null,
    proteinGoal: null,
    fibreGoal: null,
    menu: labels.map(() => ''),
    crops: [blank(), blank()],
  };
  if (!sample) return empty;
  function row(
    name: string,
    group: string,
    grams: number[],
    price: number,
    yieldPct: number,
    stock: number,
    kcal: number,
    protein: number,
    fibre: number,
  ): Crop {
    return { name, group, grams, price, yieldPct, stock, kcal, protein, fibre };
  }
  return {
    source: 'Fictional training ledger',
    asOf: '2026-12-12',
    monday: '2026-12-14',
    people: 100,
    batch: 40,
    runs: 3,
    budget: 12,
    proteinGoal: 18,
    fibreGoal: 8,
    menu: labels.map((_, i) => (i % 2 ? 'Rice with carrot dal' : 'Rice with bean dal')),
    crops: [
      row(
        'Rice',
        'Fixed',
        labels.map(() => 90),
        50,
        100,
        10,
        360,
        7,
        1,
      ),
      row(
        'Dal',
        'Fixed',
        labels.map(() => 40),
        110,
        100,
        3,
        340,
        24,
        11,
      ),
      row('Beans', 'Vegetable', [80, 0, 80, 0, 80, 0, 80], 60, 80, 2, 30, 2, 3),
      row('Carrot', 'Vegetable', [0, 80, 0, 80, 0, 80, 0], 36, 90, 4, 40, 1, 3),
    ],
  };
}
export function valid(n: Value, min = 0, max = 1e6): n is number {
  return n !== null && Number.isFinite(n) && n >= min && n <= max;
}
export function issues(w: Week): string[] {
  const errors: string[] = [];
  if (!w.source.trim() || !w.asOf) errors.push('Add a source and date.');
  if (new Date(w.monday).getUTCDay() !== 1) errors.push('Pick a Monday.');
  if (![w.people, w.batch, w.runs].every((n) => valid(n, 1) && Number.isInteger(n)))
    errors.push('Enter whole diners, batch size and runs.');
  else if (w.people! > w.batch! * w.runs!) errors.push('Daily kitchen capacity is too low.');
  if (![w.budget, w.proteinGoal, w.fibreGoal].every((n) => valid(n, 0.01)))
    errors.push('Enter positive cost, protein and fibre targets.');
  const seen = new Set<string>();
  w.crops.forEach((c, i) => {
    const key = c.name.trim().toLowerCase();
    if (!key || seen.has(key)) errors.push('Give row ' + (i + 1) + ' a unique crop name.');
    seen.add(key);
    if (
      !valid(c.price) ||
      !valid(c.stock) ||
      !valid(c.yieldPct, 0.01, 100) ||
      !valid(c.kcal, 0, 1000) ||
      !valid(c.protein, 0, 100) ||
      !valid(c.fibre, 0, 100) ||
      c.grams.some((g) => !valid(g, 0, 5000))
    )
      errors.push((c.name || 'Row ' + (i + 1)) + ': check all values, including zero portions.');
  });
  w.menu.forEach((dish, d) => {
    if (!dish.trim() || !w.crops.some((c) => valid(c.grams[d], 0.001)))
      errors.push(labels[d] + ': add lunch and portions.');
  });
  return errors;
}
const sum = (a: number[]) => a.reduce((s, n) => s + n, 0);
export const gross = (c: Crop, g: number) => g / (10 * c.yieldPct!);
function plate(w: Week, g: number[]) {
  const total = (key: 'kcal' | 'protein' | 'fibre') =>
    sum(g.map((n, i) => (n * w.crops[i][key]!) / 100));
  const cost = sum(g.map((n, i) => gross(w.crops[i], n) * w.crops[i].price!));
  const protein = total('protein'),
    fibre = total('fibre');
  const parts = targetScores(w, {cost, protein, fibre});
  const nutrition = parts.nutrition!, budgetFit = parts.cost!;
  // Preserve the existing internal swap ordering only.
  const score = 0.4 * budgetFit + 0.6 * nutrition;
  return { g, weight: sum(g), cost, kcal: total('kcal'), protein, fibre, score, nutrition, budgetFit };
}
export type Plate = ReturnType<typeof plate>;
export function compare(w: Week) {
  if (issues(w).length) return null;
  const current = labels.map((_, d) =>
    plate(
      w,
      w.crops.map((c) => c.grams[d]!),
    ),
  );
  // At most one manager-approved, equal-mass substitution per lunch.
  const proposed = current.map((base) => {
    let best = base;
    w.crops.forEach((c, i) => {
      if (c.group === 'Fixed' || !base.g[i]) return;
      w.crops.forEach((other, j) => {
        if (other.group !== c.group || base.g[j]) return;
        const g = [...base.g];
        g[j] = g[i];
        g[i] = 0;
        const option = plate(w, g);
        if (w.noIncrease && option.cost > base.cost) return;
        if (
          option.score > best.score + 1e-9 ||
          (Math.abs(option.score - best.score) < 1e-9 && option.cost < best.cost)
        )
          best = option;
      });
    });
    return best;
  });
  const average = (a: Plate[]) =>
    plate(
      w,
      w.crops.map((_, i) => sum(a.map((p) => p.g[i])) / 7),
    );
  const summary = (a: Plate[]) => ({
    ...average(a),
    nutrition: sum(a.map(p => p.nutrition)) / 7,
    budgetFit: sum(a.map(p => p.budgetFit)) / 7,
    score: sum(a.map((p) => p.score)) / 7,
    weekly: sum(a.map((p) => p.cost)) * w.people!,
  });
  return { current, proposed, before: summary(current), after: summary(proposed) };
}
export function balance(
  c: Crop,
  plates: Plate[],
  i: number,
  people: number,
  booked: Value,
  received: Value,
) {
  const required = gross(c, sum(plates.map((p) => p.g[i])) * people);
  const need = Math.max(0, required - c.stock!);
  const gap = (v: Value) => (valid(v) ? Math.round((required - c.stock! - v) * 1e9) / 1e9 : null);
  return { required, need, bookingGap: gap(booked), deliveryGap: gap(received) };
}
export function batches(people: number, size: number) {
  if (!valid(size, 1) || !valid(people, 1)) throw Error('Missing capacity');
  return { full: Math.floor(people / size), last: people % size };
}
export type RecordDay = { cooked: Value; served: Value; short: Value; left: Value; plate: Value };
export function review(a: RecordDay[]) {
  if (
    !a.length ||
    a.some(
      (r) =>
        ![r.cooked, r.served, r.short].every((n) => valid(n) && Number.isInteger(n)) ||
        r.served! > r.cooked! ||
        !valid(r.left) ||
        !valid(r.plate),
    )
  )
    return null;
  const served = sum(a.map((r) => r.served!)),
    waste = sum(a.map((r) => r.left! + r.plate!));
  return {
    served,
    leftovers: sum(a.map((r) => r.left!)),
    returns: sum(a.map((r) => r.plate!)),
    waste,
    short: sum(a.map((r) => r.short!)),
    grams: served ? (waste * 1000) / served : null,
  };
}
