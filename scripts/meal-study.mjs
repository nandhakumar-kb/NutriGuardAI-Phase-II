// From the application root run node --import tsx /path/to/meal-study.mjs
import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
const src = (name) =>
  import(pathToFileURL(process.cwd() + '/src/' + name + '.ts').href);
const { compare, start } = await src('features/hostel/week');
const { analyse, startWeek, weeklySummary, needs } = await src('chain/plan');
const votes = { yes: 0, no: 0 };
const diff = (d) => (Math.abs(d) < 1e-8 ? 'same' : d > 0 ? 'up' : 'down');
for (const mode of ['score', 'limit', 'paired']) {
  const freq = {},
    byYield = {},
    rows = [];
  for (const people of [40, 100, 120])
    for (const y of [60, 70, 80, 90, 100])
      for (let price = 20; price <= 100; price++) {
        const w = start(true);
        w.people = people;
        w.crops[3].yieldPct = y;
        w.crops[3].price = price;
        w.noIncrease = mode === 'limit';
        let { before: b, after: a, proposed } = compare(w);
        if (mode === 'paired') {
          const weekly = w.menu.map((dish, day) => {
            const active = day % 2 ? 3 : 2;
            const service = {
              confirmed: people,
              previous: [],
              away: 0,
              guests: 0,
              buffer: 0,
              capacity: 120,
              batch: 40,
              dish,
              parts: [active, 0, 1].map((item) => ({
                item,
                g: w.crops[item].grams[day],
              })),
              swap: w.crops[5 - active].name,
            };
            return analyse(service, w.crops, votes);
          });
          const both = weeklySummary(weekly);
          assert.ok(Math.abs(both.before.weekly - b.weekly) < 1e-7);
          for (const x of weekly) {
            assert.equal(x.after.grams, 210);
            assert.ok(
              x.after.protein >= x.before.protein &&
                x.after.fibre >= x.before.fibre &&
                x.after.cost <= x.before.cost + 1e-8,
            );
          }
          a = both.after;
        } else for (const x of proposed) assert.equal(x.weight, 210);
        const cost = diff(a.cost - b.cost),
          protein = diff(a.protein - b.protein);
        const key = cost + ' ' + protein;
        freq[key] = (freq[key] || 0) + 1;
        if (people === 100) {
          const c = (byYield[y] ??= { down: 0, same: 0, up: 0 });
          c[cost]++;
          rows.push([
            a.weekly - b.weekly,
            y,
            price,
            a.score,
            b.score,
            a.protein,
            b.protein,
          ]);
        }
      }
  rows.sort((a, b) => a[0] - b[0]);
  console.log({ mode, freq, byYield, min: rows[0], max: rows.at(-1) });
}
const d = startWeek(true);
const L = d.services[5];
console.log(
  'Full demonstration week',
  weeklySummary(d.services.map((s) => analyse(s, d.materials, votes))),
);
for (let b of [0, 5, 10, 20]) {
  const r = analyse({ ...L, buffer: b }, d.materials, votes);
  console.log(
    'Tuesday',
    b,
    r.counts,
    needs(L, d.materials, r.counts.planned)[0].kg,
  );
}
// Equal-mass challenge. Perturbing a carrot's attributes does not describe real produce.
const w = start(true);
const service = {
  confirmed: 100,
  previous: [],
  away: 0,
  guests: 0,
  buffer: 0,
  capacity: 120,
  batch: 40,
  dish: 'Bean dal',
  parts: [
    { item: 2, g: 80 },
    { item: 0, g: 90 },
    { item: 1, g: 40 },
  ],
  swap: 'Carrot',
};
const cases = {};
for (let price of [50, 60, 70])
  for (let protein of [1, 2, 3])
    for (let fibre of [2, 3, 4]) {
      Object.assign(w.crops[3], { price, yieldPct: 80, protein, fibre });
      const r = analyse(service, w.crops, votes);
      const changed = r.parts[0].item === 3;
      assert.equal(changed, price < 60 && protein >= 2 && fibre >= 3);
      cases[price] ??= { changed: 0, same: 0 };
      cases[price][changed ? 'changed' : 'same']++;
    }
console.log('Factorial challenge', cases);
