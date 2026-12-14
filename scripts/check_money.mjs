import { start, compare, balance } from '../src/features/hostel/week.ts';
import assert from 'node:assert/strict';
const guarded = { cheaper: 0, equal: 0, dearer: 0 };
const stats = { cheaper: 0, dearer: 0, equal: 0, beans: 0, carrot: 0 };
const close = (a, b) => assert(Math.abs(a - b) < 1e-7);
for (const people of [40, 100, 120])
  for (const y of [60, 70, 80, 90, 100])
    for (let price = 20; price <= 100; price++) {
      let w = start(true);
      w.people = people;
      w.crops[3].price = price;
      w.crops[3].yieldPct = y;
      let r = compare(w),
        cost = 8.9 + (8 * price) / y;
      let fit = (c, p) => Math.min(40, 480 / c) + (30 * p) / 18 + (30 * 7.7) / 8;
      let bean = fit(14.9, 17.5) > fit(cost, 16.7);
      close(r.before.weekly, people * (4 * 14.9 + 3 * cost));
      close(r.after.weekly, 7 * people * (bean ? 14.9 : cost));
      assert(r.after.score + 1e-9 >= r.before.score);
      for (let p of r.proposed) {
        close(p.weight, 210);
        close(p.g[2], bean ? 80 : 0);
      }
      let a = balance(w.crops[3], r.proposed, 3, people, 60, 55);
      close(a.required, bean ? 0 : (56 * people) / y);
      close(a.deliveryGap - a.bookingGap, 5);
      const safe = compare({ ...w, noIncrease: true });
      for (const [i, plate] of safe.proposed.entries()) {
        assert(plate.cost <= safe.current[i].cost);
        close(plate.weight, 210);
      }
      const change = safe.after.weekly - safe.before.weekly;
      guarded[Math.abs(change) < 1e-7 ? 'equal' : change > 0 ? 'dearer' : 'cheaper']++;
      stats[bean ? 'beans' : 'carrot']++;
      let delta = r.after.weekly - r.before.weekly;
      stats[Math.abs(delta) < 1e-7 ? 'equal' : delta > 0 ? 'dearer' : 'cheaper']++;
    }
console.log({ stats, guarded });
assert.equal(guarded.dearer, 0);
