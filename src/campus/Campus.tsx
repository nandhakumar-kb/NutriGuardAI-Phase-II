import { ScoreGuide, plateSource } from '../features/hostel/ScoreGuide';
import { useState, type ReactNode } from 'react';
import {
  calculate,
  coverage,
  inputs,
  items,
  prices,
  goals,
  changes,
  times,
  type Item,
} from './model';
import { weekdays, meals } from '../chain/plan';
import './campus.css';

const fmt = (n: number) =>
  n.toLocaleString('en-IN', { maximumFractionDigits: 1 });
const money = (n: number) =>
  '₹' +
  n.toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
const topics = [
  'Meal demand',
  'Weekly menu',
  'Recipe quantities',
  'Fruit score',
  'Nutrition & budget',
  'Alternative menu',
  'Weekly budget',
  'Daily nutrition',
  'Vegetable order',
  'Grower reports',
  'Fixed price',
  'Supply balance',
  'Waste review',
];
const pictures = [
  'meal.jpg',
  'idli.jpg',
  'basket.jpg',
  'fruits/guava.webp',
  'meal.jpg',
  'guava.jpg',
  'basket.jpg',
  'vegetables/spinach.webp',
  'tomato.jpg',
  'vegetables/tomato.webp',
  'basket.jpg',
  'tomato.jpg',
  'meal.jpg',
];
const days = [
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
  'Sunday',
];
function Bar({
  label,
  value,
  max,
  unit = '',
  alt = false,
}: {
  label: string;
  value: number;
  max: number;
  unit?: string;
  alt?: boolean;
}) {
  return (
    <div className="cp-bar">
      <div>
        <span>{label}</span>
        <strong>
          {fmt(value)}
          {unit}
        </strong>
      </div>
      <div className="cp-track">
        <i
          style={{
            width: Math.min((value / Math.max(max, 0.001)) * 100, 100) + '%',
            background: alt ? '#a53744' : '#107653',
          }}
        />
      </div>
    </div>
  );
}
function Line({ a, b }: { a: string; b: ReactNode }) {
  return (
    <div className="cp-line">
      <strong>{a}</strong>
      <span>{b}</span>
    </div>
  );
}
function Range({
  text,
  value,
  set,
  max,
  min = 0,
  step = 1,
}: {
  text: string;
  value: number;
  set: (v: number) => void;
  max: number;
  min?: number;
  step?: number;
}) {
  return (
    <label className="cp-range">
      {text} <b>{fmt(value)}</b>
      <input
        type="range"
        min={min}
        max={max}
        value={value}
        step={step}
        onChange={(e) => set(e.target.valueAsNumber)}
      />
    </label>
  );
}
export default function Campus() {
  const [page, go] = useState(() =>
      new URLSearchParams(window.location.search).get('view') === 'scores'
        ? 4
        : 0,
    ),
    [day, pickDay] = useState(0),
    [week, setWeek] = useState(0),
    [meal, setMeal] = useState(1);
  const [head, setHead] = useState(4000),
    [share, setShare] = useState(100),
    [buffer, setBuffer] = useState(0);
  const [rates, setRates] = useState(prices),
    [crop, setCrop] = useState<Item>('Tomato'),
    [stock, setStock] = useState(0);
  const [firm, setFirm] = useState(20),
    [price, setPrice] = useState(11),
    [received, setReceived] = useState(15),
    [extra, setExtra] = useState(0);
  const [served, setServed] = useState(3800),
    [pan, setPan] = useState(30),
    [plate, setPlate] = useState(20);
  const count = Math.ceil((head * share) / 100),
    n = Math.ceil((count * (100 + buffer)) / 100);
  const a = calculate(week, rates),
    trial = calculate(week, rates, true);
  const eligible = (i: number) =>
    trial[i].cost < a[i].cost &&
    trial[i].protein >= a[i].protein &&
    trial[i].fibre >= a[i].fibre &&
    trial[i].grams === a[i].grams;
  const b = a.map((s, i) => (eligible(i) ? trial[i] : s));
  type Row = (typeof a)[number];
  const sum = (list: Row[], f: (r: Row) => number) =>
    list.reduce((acc, row) => acc + f(row), 0);
  const total = (list: Row[]) => sum(list, (x) => x.cost) * n;
  const left = coverage(a),
    right = coverage(b);
  const pct = (n: number | null) =>
    n == null ? 'Missing' : n.toFixed(2) + '%';
  const pair = (x: number | null, y: number | null) => pct(x) + ' → ' + pct(y);
  const one = a[day * 4 + meal],
    portion = one.recipe[crop] ?? 0;
  const gross = (list: Row[]) =>
    Math.ceil(
      (sum(list, (x) => x.recipe[crop] ?? 0) * n * 100) / inputs[crop][1],
    ) / 1000;
  const buy = Math.max(0, gross(b) - stock);
  const current = a.slice(day * 4, day * 4 + 4),
    proposal = b.slice(day * 4, day * 4 + 4);
  const menuPicker = (
    <select
      aria-label="Day of week"
      value={day}
      onChange={(e) => pickDay(+e.target.value)}
    >
      {days.map((d, i) => (
        <option key={d} value={i}>
          {d}
        </option>
      ))}
    </select>
  );
  const titles = [
    'How many plates do we need?',
    days[day] + ' at the mess',
    'What goes into one plate?',
    'Why does apple score 40?',
    'Nutrition and budget, side by side',
    'Which dishes can we change?',
    'What does the week cost?',
    days[day] + ' per diner',
    'How much should we order?',
    'How many farmers planted it?',
    'What does a fixed rate protect?',
    'Can the cook start yet?',
    'How much food was discarded?',
  ];
  const details = [
    'The estimate assumes the same diners attend all four daily services. Verify each kitchen’s capacity before using it.',
    'Menu names come from the supplied table. Choose the Sunday rotation below. Listed choices do not imply everyone eats both options.',
    'Raw edible grams per diner are recipe assumptions. Finished weights and water differ. See all ingredient inputs below.',
    'The app compares one nutrient per 100 g. The 6 g reference is a project setting. A score of 40 does not mean an apple is unhealthy.',
    'Fruit and vegetables are compared by weight. Price affects budget fit only. Open the calculations below to check the inputs.',
    'These are proposed recipe changes. Each must cost less at equal modelled weight and maintain protein and fibre. Check allergies and kitchen feasibility.',
    'Ingredient estimates exclude labour, fuel, transport, overhead and unlisted ingredients. A 30-day projection repeats the selected week’s average.',
    'Estimated nutrients for all four services combined. Recipe assumptions cannot establish whether a diet meets individual needs.',
    'The existing store balance is deducted once for the week. Confirm stock dates before ordering. This worksheet never sends an order.',
    'A planting report is not a delivery. The Market screen counts distinct grower codes on eligible lots with planting dates. Local reports are not a census.',
    'This separate example assumes ₹6/kg production and ₹2/kg freight. The app records a rate for one booking. It cannot guarantee a buyer or payment.',
    'This separate lunch needs 20 kg after stock. Only accepted quantities count. The top-up slider represents an additional confirmed receipt.',
    'Weigh pan leftovers and plate returns separately. Do not add compost twice. Check missed requests before reducing the next batch.',
  ];
  const delta = received + extra - 20;
  const panels = [
    <>
      <Range
        text="Students"
        value={head}
        set={setHead}
        min={100}
        max={6000}
        step={100}
      />
      <Range
        text="Attendance %"
        value={share}
        set={setShare}
        min={10}
        max={100}
      />
      <Range text="Buffer %" value={buffer} set={setBuffer} max={20} />
      <Line a="Main meals per day" b={fmt(n * 3) + ' plates'} />
      <Line a="Snacks per day" b={fmt(n) + ' portions'} />
      <Line a="Seven days" b={fmt(n * 28) + ' servings'} />
    </>,
    <>
      <div className="cp-select">
        {menuPicker}
        <select
          aria-label="Sunday lunch rotation"
          value={week}
          onChange={(e) => setWeek(+e.target.value)}
        >
          {sundayLabels.map((s, i) => (
            <option value={i} key={s}>
              {s}
            </option>
          ))}
        </select>
      </div>
      {current.map((m, i) => (
        <Line key={i} a={meals[i] + ' · ' + times[i]} b={m.title} />
      ))}
    </>,
    <>
      <div className="cp-select">
        {menuPicker}
        <select
          aria-label="Meal"
          value={meal}
          onChange={(e) => setMeal(+e.target.value)}
        >
          {meals.map((m, i) => (
            <option key={m} value={i}>
              {m}
            </option>
          ))}
        </select>
      </div>
      <p>{one.title}</p>
      <div className="cp-chips">
        {Object.entries(one.recipe).map(([k, v]) => (
          <span key={k}>
            {k} <b>{v} g</b>
          </span>
        ))}
      </div>
      <Line a="Ingredients per plate" b={money(one.cost)} />
      <Line a={fmt(n) + ' portions'} b={money(one.cost * n)} />
    </>,
    <>
      <Bar
        label="Apple with skin · 2.4 g fibre"
        value={40}
        max={100}
        unit="/100"
        alt
      />
      <Bar label="Guava · 5.4 g fibre" value={90} max={100} unit="/100" />
      <Line a="Apple" b="2.4 ÷ 6 × 100 = 40" />
      <Line a="Guava" b="5.4 ÷ 6 × 100 = 90" />
      <p>
        Common guava also scores 100 for vitamin C. The app caps scores at 100.
      </p>
    </>,
    <>
      <b>Current → Proposed · Week {week + 1}</b>
      <Line
        a="Fruit + vegetable coverage"
        b={pair(left.produce, right.produce)}
      />
      <Line a="Fruit" b={pair(left.fruitPct, right.fruitPct)} />
      <Line a="Vegetables" b={pair(left.vegPct, right.vegPct)} />
      <Line a="Protein & fibre fit" b={pair(left.nutrition, right.nutrition)} />
      <Line a="Budget fit" b={pair(left.budget, right.budget)} />
      <Line
        a="Weekly ingredients"
        b={money(total(a)) + ' → ' + money(total(b))}
      />
      <p>Overall health grade unavailable. Estimates use sample recipes.</p>
      <a className="underline" href={plateSource}>
        ICMR-NIN reference plate, p. 3
      </a>
    </>,
    <>
      {Object.keys(changes).map((k) => {
        const i = +k;
        return (
          <Line
            key={k}
            a={weekdays[Math.floor(i / 4)] + ' ' + meals[i % 4]}
            b={
              <>
                {eligible(i) ? b[i].title : 'Keep original at current rates'}
                <br />
                <b>
                  {money(a[i].cost)} → {money(b[i].cost)}
                </b>
              </>
            }
          />
        );
      })}
      <p>
        All other meal slots stay unchanged. The Thursday and Saturday proposals
        include guava.
      </p>
    </>,
    <>
      <Bar label="Current week · ₹" value={total(a)} max={total(a)} alt />
      <Bar label="Proposed week · ₹" value={total(b)} max={total(a)} />
      <Line a="Estimated saving" b={money(total(a) - total(b)) + ' / week'} />
      <Line
        a="Per planned diner daily"
        b={money(total(a) / 7 / n) + ' → ' + money(total(b) / 7 / n)}
      />
      <Line
        a="30 days"
        b={money((total(a) * 30) / 7) + ' → ' + money((total(b) * 30) / 7)}
      />
    </>,
    <>
      {menuPicker}
      {(['kcal', 'protein', 'carbs', 'fat', 'fibre'] as const).map((k, i) => (
        <Line
          key={k}
          a={
            [
              'Energy (kcal)',
              'Protein (g)',
              'Carbohydrate (g)',
              'Fat (g)',
              'Fibre (g)',
            ][i]
          }
          b={
            fmt(sum(current, (x) => x[k])) +
            ' → ' +
            fmt(sum(proposal, (x) => x[k]))
          }
        />
      ))}
      <Line
        a="Daily protein & fibre fit"
        b={pair(coverage(current).nutrition, coverage(proposal).nutrition)}
      />
    </>,
    <>
      <div className="cp-select">
        <select
          aria-label="Choose ingredient"
          value={crop}
          onChange={(e) => {
            setCrop(e.target.value as Item);
            setStock(0);
          }}
        >
          {items.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
        <span>{inputs[crop][1]}% usable</span>
      </div>
      <Line a="Weekly gross kg" b={fmt(gross(a)) + ' → ' + fmt(gross(b))} />
      <Range
        text="In stock (kg)"
        value={stock}
        set={setStock}
        max={5000}
        step={10}
      />
      <Line a="Buy for new menu" b={fmt(buy) + ' kg'} />
      <Line
        a={'At ' + money(rates[crop]) + '/kg'}
        b={money(buy * rates[crop])}
      />
      <p>
        {portion} g in the selected original {weekdays[day]}{' '}
        {meals[meal].toLowerCase()}.
      </p>
    </>,
    <>
      <p>Example tomato lots for one date</p>
      <Bar label="Ravi · grower F01" value={150} max={300} unit=" kg" />
      <Bar label="Kumar · grower F02" value={150} max={300} unit=" kg" />
      <Line a="Reported growers" b="2 distinct IDs" />
      <Line a="Total listed" b="300 kg" />
      <Line a="After a 100 kg booking" b="200 kg unreserved" />
    </>,
    <>
      <Range
        text="Firm booking (kg)"
        value={firm}
        set={setFirm}
        min={1}
        max={150}
      />
      <Range
        text="Agreed ₹ per kg"
        value={price}
        set={setPrice}
        min={1}
        max={60}
      />
      <Line a="Booking value" b={money(firm * price)} />
      <Line a="Production and freight" b={money(firm * 8)} />
      <Line a="Farmer margin if all accepted" b={money(firm * (price - 8))} />
    </>,
    <>
      <Range
        text="Accepted from 20 kg order"
        value={received}
        set={setReceived}
        max={20}
      />
      <Range
        text="Accepted top-up (kg)"
        value={extra}
        set={setExtra}
        max={20}
      />
      <Bar
        label="Kitchen need"
        value={20}
        max={Math.max(20, received + extra)}
        unit=" kg"
      />
      <Bar
        label="Received"
        value={received + extra}
        max={Math.max(20, received + extra)}
        unit=" kg"
        alt={delta < 0}
      />
      <Line
        a={delta < 0 ? 'Hold cooking' : 'Crop covered'}
        b={
          !delta
            ? 'Exact match'
            : Math.abs(delta) + ' kg ' + (delta < 0 ? 'short' : 'excess')
        }
      />
    </>,
    <>
      <Range
        text="Servings at this example lunch"
        value={served}
        set={setServed}
        min={100}
        max={4000}
        step={100}
      />
      <Range text="Pan leftovers (kg)" value={pan} set={setPan} max={150} />
      <Range text="Plate returns (kg)" value={plate} set={setPlate} max={150} />
      <Line a="Edible discard" b={fmt(pan + plate) + ' kg'} />
      <Line
        a="Waste per serving"
        b={fmt((1000 * (pan + plate)) / served) + ' g'}
      />
    </>,
  ];
  return (
    <div className="campus">
      <nav>
        <button onClick={() => go((page + 12) % 13)}>← Back</button>
        <select
          aria-label="Topic"
          value={page}
          onChange={(e) => go(+e.target.value)}
        >
          {topics.map((t, i) => (
            <option key={t} value={i}>
              {i + 1}. {t}
            </option>
          ))}
        </select>
        <button onClick={() => go((page + 1) % 13)}>Next →</button>
      </nav>
      <section className="cp-story" key={page}>
        <header>
          <b>NUTRIGUARD AI　/　PHASE II</b>
          <span>
            {String(page + 1).padStart(2, '0')} / 13　 {topics[page]}
          </span>
        </header>
        <h1>{titles[page]}</h1>
        <div className="cp-grid">
          <img
            src={
              '/phase-ii/' +
              (page === 8 && ['Tomato', 'Carrot', 'Spinach'].includes(crop)
                ? 'vegetables/' + crop.toLowerCase() + '.webp'
                : pictures[page])
            }
            alt=""
          />
          <div className="cp-main">{panels[page]}</div>
        </div>
        <p className="cp-explain">{details[page]}</p>
        <footer>
          {page === 3
            ? 'USDA FoodData Central · 171688 and 173044 · project scoring rule'
            : page === 1
              ? 'Student-supplied weekly menu · Sunday lunch rotates over three weeks'
              : page >= 9
                ? 'Illustrative transaction or service · no actual farmer or campus records'
                : 'Student-supplied menu · illustrative weights, rates and targets · Sunday rotation ' +
                  (week + 1)}
        </footer>
      </section>
      {page === 4 && (
        <details className="cp-proof">
          <summary>Check each calculation and source</summary>
          <p>
            Reference per day for a 2,000 kcal example from{' '}
            <a href={plateSource}>ICMR-NIN, page 3</a> — 100 g fruit and 400 g
            vegetables excluding potatoes. We count mushrooms with vegetables.
            We sum listed edible raw weights only. Actual intake is unknown.
          </p>
          <Line
            a="Fruit grams ÷ 700 × 100"
            b={left.fruit + ' → ' + right.fruit + ' g'}
          />
          <Line
            a="Vegetable grams ÷ 2,800 × 100"
            b={left.veg + ' → ' + right.veg + ' g'}
          />
          <Line
            a="Combined grams ÷ 3,500 × 100"
            b={left.fruit + left.veg + ' → ' + (right.fruit + right.veg) + ' g'}
          />
          <ScoreGuide />
          <Line a="Mean protein fit" b={pair(left.protein, right.protein)} />
          <Line a="Mean fibre fit" b={pair(left.fibre, right.fibre)} />
          <p>
            Average all 28 services equally because counts match. Weekly cost
            sums unrounded per-plate costs × {fmt(n)} portions per service.
            Prices and targets are examples. The menu lists Maggi but the exact
            pack and seasoning are unknown. No sodium score is inferred.
          </p>
          <a href="https://github.com/nandhakumar-kb/NutriGuardAI-Phase-II/blob/main/src/campus/model.ts">
            Recipe weights and coverage code
          </a>
          {days.map((d, i) => (
            <details key={d}>
              <summary>{d} · current → proposed</summary>
              {[a, b].map((list, j) => {
                const slice = list.slice(i * 4, i * 4 + 4),
                  result = coverage(slice);
                return (
                  <div key={j}>
                    <h3>
                      {j ? 'Proposed' : 'Current'} · {result.fruit} g fruit +{' '}
                      {result.veg} g vegetables
                    </h3>
                    {slice.map((r, k) => (
                      <div key={k}>
                        <b>
                          {meals[k]} · {r.title}
                        </b>
                        <p>
                          {Object.entries(r.recipe)
                            .map(([name, g]) => name + ' ' + g + ' g')
                            .join(', ')}
                        </p>
                        <Line
                          a="Protein"
                          b={
                            fmt(r.protein) +
                            ' / ' +
                            goals[k][1] +
                            ' g · ' +
                            pct(r.points.protein)
                          }
                        />
                        <Line
                          a="Fibre"
                          b={
                            fmt(r.fibre) +
                            ' / ' +
                            goals[k][2] +
                            ' g · ' +
                            pct(r.points.fibre)
                          }
                        />
                        <Line
                          a="Budget"
                          b={
                            money(r.cost) +
                            ' / ₹' +
                            goals[k][0] +
                            ' · ' +
                            pct(r.points.cost)
                          }
                        />
                      </div>
                    ))}
                  </div>
                );
              })}
            </details>
          ))}
        </details>
      )}
      <details>
        <summary>Menu, sources and assumptions</summary>
        <p>
          Student-supplied KPR menu, 14 Dec 2026. Headcount is approximate. No
          campus purchase invoices, attendance logs or recipe sheets were
          provided. Values are provisional teaching inputs. Adjust the sliders
          to test a scenario. Changes stay in this tab and reset on reload.
        </p>
        <p>
          Model uses partial raw ingredient baskets per portion. Water,
          seasoning, tea leaves, some chutneys and minor sides are excluded.
          Fryums use appalam as a proxy, vermicelli uses rava, mixed pulses use
          dal or chickpeas. The 30 g sundal and boiled peanut portions assume 15
          g dry chickpea and 25 g raw peanut respectively. We model pori rather
          than bonda, rice with curd on Sunday night, a 50 g edible egg, one 100
          g banana, 50 g biscuits and 70 g milk per snack. “Full boil” is
          unresolved and omitted. Friday idiyappam extras are excluded pending
          separate counts. Mixed chicken and vegetable options are modelled
          together. The scores cannot establish clinical suitability.
        </p>
        <p>
          Targets are examples. Current → proposed shows an equal
          ingredient-weight comparison. Snack changes use the chickpea rate and
          composition for roasted gram. Prices, yields and composition are
          estimates, not supplier quotes or laboratory measurements.
        </p>
        {goals.map((g, i) => (
          <p key={i}>
            {meals[i]} · ₹{g[0]} · {g[1]} g protein · {g[2]} g fibre
          </p>
        ))}
        <p>
          Fruit comparison sources:{' '}
          <a href="https://fdc.nal.usda.gov/food-details/171688/nutrients">
            apple
          </a>{' '}
          and{' '}
          <a href="https://fdc.nal.usda.gov/food-details/173044/nutrients">
            guava
          </a>
          . Photos from the NutriGuardAI project. See Market in the main app for
          local grower records. The last four examples are independent practice
          cases.
        </p>
        {days.map((d, i) => (
          <div key={d}>
            <h2>{d}</h2>
            {a.slice(i * 4, i * 4 + 4).map((r, j) => (
              <p key={j}>
                <b>
                  {meals[j]} • {times[j]}
                </b>{' '}
                {r.title} · {money(r.cost)} per serving
              </p>
            ))}
          </div>
        ))}
      </details>
      <details>
        <summary>Ingredient prices and nutrient assumptions</summary>
        <p>
          Change the purchase rate per kg. Values below describe raw edible 100
          g, with assumed usable yield. Unknown market rates must be confirmed
          before ordering.
        </p>
        {items.map((k) => (
          <div key={k} className="cp-line">
            <label>
              {k} ₹/kg{' '}
              <input
                type="number"
                min="0"
                max="100000"
                step="any"
                key={k}
                defaultValue={prices[k]}
                onBlur={(e) => {
                  const x = e.target.valueAsNumber;
                  if (!Number.isFinite(x) || x < 0 || x > 100000) {
                    e.target.value = String(rates[k]);
                    return;
                  }
                  setRates({ ...rates, [k]: x });
                }}
              />
            </label>
            <span>
              {inputs[k][1]}% yield · {inputs[k][2]} kcal · {inputs[k][3]} g
              protein · {inputs[k][4]} g fibre · {inputs[k][5]} g carbs ·{' '}
              {inputs[k][6]} g fat
            </span>
          </div>
        ))}
      </details>
    </div>
  );
}
const sundayLabels = ['Week 1 · biryani', 'Week 2 · gravy', 'Week 3 · fish'];
