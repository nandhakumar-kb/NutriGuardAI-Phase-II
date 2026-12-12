import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { balance, batches, blank, compare, gross, issues, labels, review, start, valid } from './week';
import type { Crop, Value, Week, RecordDay } from './week';
import './weekly.css';

type Supply = { farmer: string; booked: Value; quote: Value; received: Value };
type Ledger = {
  w: Week;
  stage: number;
  useAlt: boolean;
  supply: Supply[];
  days: RecordDay[];
  log: string;
  date: string;
  locked: string;
};
const steps = ['Plan', 'Compare', 'Supply', 'Cook', 'Review'];
const prompts = [
  'Set portions for seven lunches',
  'Choose a menu before ordering',
  'Count what actually arrived',
  'Weigh each batch, then record service',
  'Check waste and missed requests',
];
const money = (n: number) =>
  '₹' + Math.abs(n).toLocaleString('en-IN', { maximumFractionDigits: 2, minimumFractionDigits: 2 });
function Stat({ name, value, alert = false }: { name: string; value: string; alert?: boolean }) {
  return (
    <div className={alert ? 'stat caution' : 'stat'}>
      <span>{name}</span>
      <strong>{value}</strong>
    </div>
  );
}
const titles = ['Plan the week', 'Compare menus', 'Check supply', 'Cook lunches', 'Review waste'];
const pictures = ['meal', 'basket', 'tomato', 'idli', 'guava'];
const fmt = (v: Value) =>
  v === null ? 'Missing' : v.toLocaleString('en-IN', { maximumFractionDigits: 3 });
const gap = (v: Value) =>
  v === null
    ? 'Unknown'
    : v > 0
      ? fmt(Math.ceil(v * 1000) / 1000) + ' kg short'
      : v < 0
        ? fmt(-v) + ' kg extra'
        : 'Covered';
const key = (demo: boolean) => 'nutriguard.week.1.' + (demo ? 'example' : 'local');
function startDemoDays() {
  return labels.map(() => ({ cooked: 100, served: 95, short: 0, left: 1, plate: 0.9 }));
}
function loadBlankDays(): RecordDay[] {
  return labels.map(() => ({ cooked: null, served: null, short: null, left: null, plate: null }));
}
function load(demo: boolean): Ledger {
  try {
    const l = JSON.parse(localStorage.getItem(key(demo)) || 'null');
    if (l?.w?.crops?.length && l.days?.length === 7 && titles[l.stage]) return l;
  } catch {
    /* persistent storage is optional */
  }
  return {
    w: start(demo),
    stage: 0,
    useAlt: true,
    supply: [],
    locked: '',
    log: demo ? 'Fictional kitchen sheet' : '',
    date: demo ? '2026-12-20' : '',
    days: demo ? startDemoDays() : loadBlankDays(),
  };
}
function number(label: string, v: Value, change: (v: Value) => void) {
  return (
    <label key={label}>
      {label}
      <input
        type="number"
        min="0"
        step="any"
        value={v ?? ''}
        onChange={(e) => change(e.target.value === '' ? null : Number(e.target.value))}
      />
    </label>
  );
}
function field(label: string, v: string, change: (v: string) => void, date = false) {
  return (
    <label key={label}>
      {label}
      <input type={date ? 'date' : 'text'} value={v} onChange={(e) => change(e.target.value)} />
    </label>
  );
}
function dateAt(monday: string, i: number) {
  const date = new Date(monday);
  date.setUTCDate(date.getUTCDate() + i);
  return date.toISOString().slice(0, 10);
}
function download(l: Ledger, sample: boolean) {
  const data = JSON.stringify(
    { sample, ledger: l, comparison: compare(l.w), results: review(l.days) },
    null,
    2,
  );
  const url = URL.createObjectURL(new Blob([data], { type: 'application/json' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = 'lunch-' + l.w.monday + '.json';
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
export function Weekly() {
  const [demo, switchDemo] = useState(true);
  return <Workspace key={String(demo)} demo={demo} toggle={() => switchDemo(!demo)} />;
}
function Workspace({ demo, toggle }: { demo: boolean; toggle: () => void }) {
  const [l, set] = useState(() => load(demo));
  const [lost, warn] = useState(false);
  useEffect(() => {
    try {
      localStorage.setItem(key(demo), JSON.stringify(l));
    } catch {
      warn(true);
    }
  }, [l, demo]);
  const { w, stage, supply, days } = l;
  const patch = (p: Partial<Ledger>) => set({ ...l, ...p });
  function go(stage: number, p: Partial<Ledger> = {}) {
    patch({ ...p, stage });
    window.scrollTo(0, 0);
  }
  const edit = (p: Partial<Week>) => patch({ w: { ...w, ...p } });
  const crop = (i: number, p: Partial<Crop>) =>
    edit({ crops: w.crops.map((c, j) => (j === i ? { ...c, ...p } : c)) });
  const errors = issues(w),
    r = compare(w);
  const plan = (l.useAlt ? r?.proposed : r?.current) ?? [];
  const totals = review(days);
  const changes = r?.proposed.some((p, d) => p !== r.current[d]);
  const diff = r ? r.after.weekly - r.before.weekly : null;
  const swaps = r?.proposed.filter((p, i) => p !== r.current[i]).length;
  const outstanding =
    stage === 2 && r
      ? supply.filter((item, i) => {
          const gap = balance(w.crops[i], plan, i, w.people!, item.booked, item.received).deliveryGap;
          return gap === null || gap > 0;
        }).length
      : null;
  const limits = r ? batches(w.people!, w.batch!) : null;
  const ready =
    r &&
    supply.length === w.crops.length &&
    supply.every((s, i) => {
      const diff = balance(w.crops[i], plan, i, w.people!, s.booked, s.received);
      return (
        valid(s.booked) &&
        (!s.booked || s.farmer.trim()) &&
        (s.quote === null || valid(s.quote)) &&
        diff.deliveryGap !== null &&
        diff.deliveryGap <= 0
      );
    }) &&
    l.log.trim() &&
    l.date;
  function commit() {
    if (!r) return;
    go(2, {
      useAlt: Boolean(changes && l.useAlt),
      locked: new Date().toISOString(),
      supply: w.crops.map((c, i) => {
        const need = balance(c, plan, i, w.people!, null, null).need;
        return demo
          ? { farmer: 'Demo farm', booked: Math.floor(need), quote: 1, received: Math.ceil(need) }
          : { farmer: '', booked: null, quote: null, received: null };
      }),
    });
  }
  return (
    <div className="week">
      <div className="bar">
        <Link to="/hostel">← Daily planner</Link>
        <button onClick={toggle}>{demo ? 'My local week' : 'Sample week'}</button>
      </div>
      <div key={stage} className="chapter">
        <header>
          <img src={'/phase-ii/' + pictures[stage] + '.jpg'} alt="" />
          <div>
            <small>
              {demo ? 'FICTIONAL SAMPLE' : 'LOCAL WEEK'} · {stage + 1} / 5
            </small>
            <h1>{titles[stage]}</h1>
            <p>{prompts[stage]}</p>
          </div>
        </header>
        <ol className="track" aria-label="Lunch planning steps">
          {steps.map((title, i) => (
            <li
              key={title}
              aria-current={stage === i ? 'step' : undefined}
              className={i < stage ? 'done' : ''}
            >
              <span>{i < stage ? '✓' : i + 1}</span>
              {title}
            </li>
          ))}
        </ol>
        <p>
          {lost ? 'Storage unavailable. Reload loses edits.' : 'Saved on this device only.'}{' '}
          {demo ? 'All inputs and outcomes are examples.' : 'Use group totals only.'}
        </p>
        {stage > 0 && (
          <aside className="source">
            {w.monday} · {w.people} diners daily · {w.source} ({w.asOf})
            {l.locked && (
              <p>
                {l.useAlt ? 'Proposed' : 'Current'} menu locked {new Date(l.locked).toLocaleString()}
              </p>
            )}
          </aside>
        )}
        {stage === 0 && (
          <>
            {r && (
              <div className="stats">
                <Stat name="Planned plates" value={fmt(w.people! * 7)} />
                <Stat name="Current week" value={money(r.before.weekly)} />
                <Stat name="Daily batches" value={fmt(Math.ceil(w.people! / w.batch!))} />
              </div>
            )}
            {demo && r && (
              <button className="next" onClick={() => go(1, { useAlt: Boolean(changes) })}>
                Compare lunches →
              </button>
            )}
            <details className="sheet" open={!demo}>
              <summary>Week and targets</summary>
              <p>
                Use a dated sheet covering recipes, stock, prices, raw nutrients and limits. Combine
                sources in the note.
              </p>
              <div className="fields">
                {field('Source / references', w.source, (source) => edit({ source }))}
                {field('Input date', w.asOf, (asOf) => edit({ asOf }), true)}
                {field('First Monday', w.monday, (monday) => edit({ monday }), true)}
                {number('Diners / lunch', w.people, (people) => edit({ people }))}
                {number('Plates / batch', w.batch, (batch) => edit({ batch }))}
                {number('Max batches / day', w.runs, (runs) => edit({ runs }))}
                {number('Target ₹ / plate', w.budget, (budget) => edit({ budget }))}
                {number('Protein goal g', w.proteinGoal, (proteinGoal) => edit({ proteinGoal }))}
                {number('Fibre goal g', w.fibreGoal, (fibreGoal) => edit({ fibreGoal }))}
              </div>
            </details>
            <details className="sheet" open={!demo}>
              <summary>Current lunches</summary>
              <div className="fields">
                {labels.map((day, d) =>
                  field(day, w.menu[d], (name) =>
                    edit({ menu: w.menu.map((n, i) => (i === d ? name : n)) }),
                  ),
                )}
              </div>
            </details>
            <h2>Ingredients</h2>
            <p>
              Enter raw edible grams per plate. Use 0 for absent crops. Include alternatives with zero
              portions. Mark only interchangeable ingredients in the same swap group.
            </p>
            {w.crops.map((c, i) => (
              <details className="sheet" key={i} open={!demo || i >= 4}>
                <summary>
                  {c.name || 'Crop ' + (i + 1)}{' '}
                  <span>
                    {c.price === null ? 'Add price' : money(c.price) + '/kg'} ·{' '}
                    {c.stock === null ? 'Add stock' : fmt(c.stock) + ' kg stored'}
                  </span>
                </summary>
                <div className="bar">
                  <strong>Crop {i + 1}</strong>
                  {w.crops.length > 1 && (
                    <button onClick={() => edit({ crops: w.crops.filter((_, j) => j !== i) })}>
                      Remove
                    </button>
                  )}
                </div>
                <div className="fields">
                  {field('Name', c.name, (name) => crop(i, { name }))}
                  <label>
                    Swap group
                    <select value={c.group} onChange={(e) => crop(i, { group: e.target.value })}>
                      {['Fixed', 'Grain', 'Pulse', 'Vegetable', 'Fruit'].map((x) => (
                        <option key={x}>{x}</option>
                      ))}
                    </select>
                  </label>
                  {number('₹ / bought kg', c.price, (price) => crop(i, { price }))}
                  {number('Edible yield %', c.yieldPct, (yieldPct) => crop(i, { yieldPct }))}
                  {number('Stock kg', c.stock, (stock) => crop(i, { stock }))}
                  {number('kcal / 100 g', c.kcal, (kcal) => crop(i, { kcal }))}
                  {number('Protein g / 100 g', c.protein, (protein) => crop(i, { protein }))}
                  {number('Fibre g / 100 g', c.fibre, (fibre) => crop(i, { fibre }))}
                </div>
                <div className="fields portions">
                  {labels.map((day, d) =>
                    number(day + ' g', c.grams[d], (v) =>
                      crop(i, { grams: c.grams.map((a, j) => (j === d ? v : a)) }),
                    ),
                  )}
                </div>
              </details>
            ))}
            <button onClick={() => edit({ crops: [...w.crops, blank()] })}>+ Add crop</button>
            {!!errors.length && (
              <aside role="alert">
                {errors.map((x) => (
                  <p key={x}>{x}</p>
                ))}
              </aside>
            )}
            {(!demo || !r) && (
              <button className="next" disabled={!r} onClick={() => go(1, { useAlt: Boolean(changes) })}>
                Compare lunches →
              </button>
            )}
          </>
        )}
        {stage === 1 && r && (
          <>
            <section>
              <h2>
                {7 * w.people!} plates · {swaps} {swaps === 1 ? 'day changes' : 'days change'}
              </h2>
              <label className="limit">
                <input
                  type="checkbox"
                  checked={!!w.noIncrease}
                  onChange={(e) => {
                    const updated = { ...w, noIncrease: e.target.checked };
                    const next = compare(updated)!;
                    patch({ w: updated, useAlt: next.proposed.some((p, i) => p !== next.current[i]) });
                  }}
                />
                Never raise the cost of a day’s plate
              </label>
              <div className="stats" aria-live="polite">
                <Stat
                  name={diff! > 0 ? 'Extra per week' : diff! < 0 ? 'Less per week' : 'Same cost'}
                  value={money(diff!)}
                  alert={diff! > 0}
                />
                <Stat
                  name="Protein change"
                  value={
                    (r.after.protein > r.before.protein ? '+' : '') +
                    fmt(r.after.protein - r.before.protein) +
                    ' g'
                  }
                  alert={r.after.protein < r.before.protein}
                />
                <Stat name="Proposed fit" value={r.after.score.toFixed(1) + '/100'} />
              </div>
              <p>Per plate, except weekly cost. Stock at replacement price.</p>
              <table aria-label="Menu comparison">
                <thead>
                  <tr>
                    <th>Measure</th>
                    <th>Current</th>
                    <th>Proposed</th>
                    <th>Change</th>
                  </tr>
                </thead>
                <tbody>
                  {(
                    [
                      ['cost', '₹ / plate'],
                      ['weekly', 'Week ₹'],
                      ['weight', 'Raw g'],
                      ['kcal', 'kcal'],
                      ['protein', 'Protein g'],
                      ['fibre', 'Fibre g'],
                      ['score', 'Fit / 100'],
                    ] as const
                  ).map(([k, title]) => {
                    const delta = r.after[k] - r.before[k];
                    return (
                      <tr key={k}>
                        <th>{title}</th>
                        <td>{fmt(r.before[k])}</td>
                        <td>{fmt(r.after[k])}</td>
                        <td>
                          {delta > 1e-8 ? '+' : ''}
                          {fmt(delta)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              <p>
                Costs exclude labour and fuel. Nutrients use raw edible weights before cooking losses.
              </p>
              {r.after.protein < r.before.protein && (
                <aside>
                  Protein falls by {fmt(r.before.protein - r.after.protein)} g per plate. Check the
                  trade-off before locking.
                </aside>
              )}
              {diff! > 0 && (
                <aside>The proposal costs more. Turn on the price limit or keep the current menu.</aside>
              )}
              <details>
                <summary>How we score lunch</summary>
                <p>
                  Lunch fit averages daily points. Cost earns 40 × target / cost, protein and fibre each
                  earn 30 × grams / goal. Cap each ratio at 1. Zero cost earns 40. Separate from Phase I
                  food scores.
                </p>
                <p>
                  Try one equal-weight swap per day. Highest fit wins, then lowest cost. Check variety
                  and acceptability yourself.
                </p>
              </details>
              {!changes && (
                <aside>No swap improves fit within these rules. The current menu stays selected.</aside>
              )}
            </section>
            <h2>Daily portions</h2>
            {labels.map((day, d) => (
              <details key={day} className="sheet">
                <summary>
                  {day} · {w.menu[d]}{' '}
                  <span>
                    {r.current[d] === r.proposed[d]
                      ? 'No change'
                      : r.proposed[d].g
                          .map((g, i) => (g && !r.current[d].g[i] ? 'Use ' + w.crops[i].name : ''))
                          .join('')}
                  </span>
                </summary>
                {['Current', 'Proposed'].map((title, j) => {
                  const p = (j ? r.proposed : r.current)[d];
                  return (
                    <p key={title}>
                      <strong>
                        {title} · ₹{fmt(p.cost)}
                      </strong>
                      <br />
                      {p.g
                        .map((g, i) => (g ? w.crops[i].name + ' ' + fmt(g) + ' g' : ''))
                        .filter(Boolean)
                        .join(' · ')}
                    </p>
                  );
                })}
              </details>
            ))}
            <label>
              Use for purchasing
              <select
                value={l.useAlt ? 'alt' : 'base'}
                onChange={(e) => patch({ useAlt: e.target.value === 'alt' })}
              >
                <option value="base">Current</option>
                {changes && <option value="alt">Proposed</option>}
              </select>
            </label>
            <p>Lock portions before recording deliveries. Starting over clears this local week.</p>
            <button className="next" onClick={commit}>
              Lock and check supply →
            </button>
          </>
        )}
        {stage === 2 && r && (
          <>
            <section>
              <h2>{outstanding ? outstanding + ' crops need receipts' : 'All crop needs covered'}</h2>
              <p>Confirm received kg for each crop. Use 0 when nothing arrived.</p>
              <details>
                <summary>How much should I buy?</summary>
                <p>
                  Gross kg = total edible kg ÷ yield fraction. Deduct opening stock once. Need rounds up
                  to a gram. Bookings and receipts each cover the same need. Enter total received,
                  including any top-up. Quotes never count as supply. No orders sent.
                </p>
              </details>
              <div className="fields">
                {field('Log source', l.log, (log) => patch({ log }))}
                {field('Log date', l.date, (date) => patch({ date }), true)}
              </div>
            </section>
            {supply.map((s, i) => {
              const c = w.crops[i],
                b = balance(c, plan, i, w.people!, s.booked, s.received);
              const change = (v: Partial<Supply>) =>
                patch({ supply: supply.map((a, j) => (j === i ? { ...a, ...v } : a)) });
              return (
                <section key={i}>
                  <h2>
                    {c.name} · need {fmt(Math.ceil(b.need * 1000 - 1e-9) / 1000)} kg
                  </h2>
                  <p>
                    Gross {fmt(b.required)} kg · Stock {fmt(c.stock)} kg
                  </p>
                  <div className="fields">
                    {field('Farm / booking ref', s.farmer, (farmer) => change({ farmer }))}
                    {number('Booked kg', s.booked, (booked) => change({ booked }))}
                    {number('Optional quote kg', s.quote, (quote) => change({ quote }))}
                    {number('Received kg', s.received, (received) => change({ received }))}
                  </div>
                  <p>After bookings · {gap(b.bookingGap)}</p>
                  <strong
                    className={
                      b.deliveryGap === null || b.deliveryGap > 0 ? 'receipt pending' : 'receipt'
                    }
                  >
                    After receipts · {gap(b.deliveryGap)}
                  </strong>
                </section>
              );
            })}
            {!ready && (
              <aside>
                Add the dated log, booking references for positive bookings and confirmed quantities.
                Enter 0 if none. Resolve receipt gaps before cooking.
              </aside>
            )}
            <button className="next" disabled={!ready} onClick={() => go(3)}>
              Open batch sheets →
            </button>
          </>
        )}
        {stage === 3 && limits && (
          <>
            <section>
              <h2>
                {limits.full ? limits.full + ' × ' + w.batch + ' plates' : ''}
                {!!limits.last && (limits.full ? ' + ' : '') + limits.last + ' plates'}
              </h2>
              <p>
                Weigh gross ingredients before trimming. Record actual portions cooked, diners served and
                requests left short. Weigh edible leftovers and plate returns separately in kg.
              </p>
            </section>
            {days.map((a, d) => {
              const change = (v: Partial<RecordDay>) =>
                patch({ days: days.map((x, j) => (j === d ? { ...x, ...v } : x)) });
              return (
                <section key={d}>
                  <h2>
                    {labels[d]} · {dateAt(w.monday, d)}
                  </h2>
                  {[limits.full ? w.batch! : 0, limits.last].filter(Boolean).map((size) => (
                    <p key={size}>
                      <strong>Per {size} plates</strong>
                      <br />
                      {plan[d].g
                        .map((g, i) =>
                          g ? w.crops[i].name + ' ' + fmt(gross(w.crops[i], g * size)) + ' kg' : '',
                        )
                        .filter(Boolean)
                        .join(' · ')}
                    </p>
                  ))}
                  <div className="fields">
                    {number('Cooked', a.cooked, (cooked) => change({ cooked }))}
                    {number('Served', a.served, (served) => change({ served }))}
                    {number('Short', a.short, (short) => change({ short }))}
                    {number('Left kg', a.left, (left) => change({ left }))}
                    {number('Plate kg', a.plate, (plate) => change({ plate }))}
                  </div>
                  {!review([a]) && <p>Complete all counts and weights. Served cannot exceed cooked.</p>}
                </section>
              );
            })}
            <button className="next" disabled={!totals} onClick={() => go(4)}>
              Review the week →
            </button>
          </>
        )}
        {stage === 4 && totals && r && (
          <>
            <section>
              <h2>
                {fmt(totals.served)} served · {totals.short} short
              </h2>
              <p>
                {7 * w.people!} planned · ₹{fmt((l.useAlt ? r.after : r.before).weekly)} estimated
                ingredients
              </p>
              <strong>
                {fmt(totals.waste)} kg edible waste ·{' '}
                {totals.grams === null ? 'No servings' : fmt(totals.grams) + ' g / serving'}
              </strong>
              <div className="stats">
                <Stat name="Pan discard" value={fmt(totals.leftovers) + ' kg'} />
                <Stat name="Plate returns" value={fmt(totals.returns) + ' kg'} />
                <Stat name="Unfilled" value={fmt(totals.short)} alert={totals.short > 0} />
              </div>
              <p>
                {totals.short > 0
                  ? 'Check unfilled requests before cutting portions.'
                  : totals.waste === 0
                    ? 'No edible discard recorded. Confirm measured zeros.'
                    : totals.leftovers > totals.returns
                      ? 'More food remained in pans. Review attendance and the last batch.'
                      : totals.leftovers < totals.returns
                        ? 'More food came back on plates. Ask about portions and preferences.'
                        : 'Both streams are equal. Review pan and plate records together.'}
              </p>
              <p>
                Leftovers plus plate returns. Log from {l.log} · {l.date}
              </p>
              <table aria-label="Service records">
                <thead>
                  <tr>
                    <th>Day</th>
                    <th>Cooked</th>
                    <th>Served</th>
                    <th>Short</th>
                    <th>Waste kg</th>
                  </tr>
                </thead>
                <tbody>
                  {days.map((a, d) => (
                    <tr key={d}>
                      <th>{labels[d]}</th>
                      <td>{a.cooked}</td>
                      <td>{a.served}</td>
                      <td>{a.short}</td>
                      <td>{fmt(a.left! + a.plate!)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>
            <button className="next" onClick={() => download(l, demo)}>
              Save week as JSON
            </button>
          </>
        )}
      </div>
      <div className="bar">
        {stage > 0 && stage !== 2 && <button onClick={() => go(stage - 1)}>← Back</button>}
        {l.locked && (
          <button
            onClick={() => {
              if (
                confirm(
                  'Clear deliveries and service records to edit this menu? Save the review first if needed.',
                )
              ) {
                const fresh = loadBlankDays();
                go(0, {
                  locked: '',
                  supply: [],
                  log: demo ? l.log : '',
                  date: demo ? l.date : '',
                  days: demo ? startDemoDays() : fresh,
                });
              }
            }}
          >
            Unlock and reset records
          </button>
        )}
      </div>
    </div>
  );
}
