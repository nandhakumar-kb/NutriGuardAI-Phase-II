import { Link } from 'react-router-dom';
import { ScoreGuide } from '../features/hostel/ScoreGuide';
import { WeekView, Guide } from './Insights';
import { useState } from 'react';
import { latestPlan, rows, type Props } from './contract';
import {
  analyse,
  attendance,
  dateOf,
  meals,
  scoreParts,
  needs,
  startWeek,
  fruitSnacks,
  weekdays,
  weeklySummary,
  type Material,
  type Service,
} from './plan';
import { fmt, rupees } from './market';
import type { Value } from '../features/hostel/week';
import './plan.css';

function field(label: string, v: Value, set: (n: Value) => void, max = 100000) {
  return (
    <label>
      {label}
      <input
        type="number"
        min="0"
        max={max}
        step="any"
        value={v ?? ''}
        onChange={(e) =>
          set(e.target.value === '' ? null : Number(e.target.value))
        }
      />
    </label>
  );
}
function Student({ post, events, actor, demo }: Props) {
  const [date, setDate] = useState(demo ? '2026-12-15' : '');
  const [meal, pick] = useState('Lunch');
  const [attend, coming] = useState(true);
  const [pref, edit] = useState('');
  const response = rows(events, 'vote')
    .filter(
      (e) =>
        e.actor === actor.name && e.data.date === date && e.data.meal === meal,
    )
    .at(-1)?.data;
  return (
    <section className="panel">
      <h2>Will you eat here?</h2>
      <div className="grid2">
        <label>
          Meal date
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
          />
        </label>
        <label>
          Meal
          <select value={meal} onChange={(e) => pick(e.target.value)}>
            {meals.map((m) => (
              <option key={m}>{m}</option>
            ))}
          </select>
        </label>
        <label>
          Attendance
          <select
            value={String(attend)}
            onChange={(e) => coming(e.target.value === 'true')}
          >
            <option value="true">Eating here</option>
            <option value="false">Away</option>
          </select>
        </label>
        <label>
          Dish request · optional
          <input
            maxLength={60}
            value={pref}
            onChange={(e) => edit(e.target.value)}
          />
        </label>
      </div>
      <p>Share dish names only. Do not enter personal or health details.</p>
      <button
        className="primary"
        disabled={!date}
        onClick={() =>
          void post('vote', { date, meal, attend, preference: pref.trim() })
        }
      >
        Save attendance
      </button>
      {response && (
        <p role="status">
          Recorded · {response.attend ? 'Eating here' : 'Away'}{' '}
          {response.preference}
        </p>
      )}
    </section>
  );
}
export default function Planning(props: Props) {
  const { events, post, actor, demo } = props;
  const [draft, update] = useState(() => startWeek(demo));
  const [idx, focus] = useState(5);
  const [proposed, choose] = useState(false);
  const [pending, setPending] = useState(false);
  const plan = latestPlan(events);
  if (plan)
    return (
      <section className="panel">
        <h2>
          {plan.date} · {plan.meal}
        </h2>
        <strong>{plan.menu}</strong>
        <p>
          {fmt(plan.forecast)} forecast · {fmt(plan.servings)} servings ·{' '}
          {fmt(plan.batch)} per batch at most
        </p>
        <p>{plan.source}</p>
        <div className="scroll" tabIndex={0}>
          <table>
            <thead>
              <tr>
                <th>Crop</th>
                <th>g / plate</th>
                <th>Yield</th>
                <th>Stock kg</th>
                <th>Buy kg</th>
                <th>₹ / kg</th>
              </tr>
            </thead>
            <tbody>
              {plan.needs.map((n) => (
                <tr key={n.crop}>
                  <th>{n.crop}</th>
                  <td>{n.grams}</td>
                  <td>{n.yieldPct}%</td>
                  <td>{n.stock}</td>
                  <td>{n.kg}</td>
                  <td>{n.price}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p>Published service. Check supply before cooking.</p>
      </section>
    );
  if (actor.role === 'student') return <Student {...props} />;
  if (actor.role !== 'manager' && !demo)
    return (
      <section className="panel">
        Waiting for the manager to publish a service.
      </section>
    );
  const { services, materials, monday } = draft;
  const s = services[idx],
    meal = meals[idx % 4],
    date = dateOf(monday, idx);
  const votes = rows(events, 'vote');
  const responses = services.map((_, i) =>
    attendance(votes, dateOf(monday, i), meals[i % 4]),
  );
  const list = services.map((slot, i) =>
    analyse(slot, materials, responses[i]),
  );
  const a = list[idx],
    counts = a?.counts;
  const summary = weeklySummary(list);
  const scoreBefore = a && scoreParts(s, a.before);
  const scoreAfter = a && scoreParts(s, a.after);
  const recipe = proposed && a ? { dish: a.suggestion, parts: a.parts } : s;
  const ingredients = counts ? needs(recipe, materials, counts.planned) : [];
  const change = (v: Partial<Service>) =>
    update({
      ...draft,
      services: services.map((slot, i) =>
        i === idx ? { ...slot, ...v } : slot,
      ),
    });
  const setMaterial = (i: number, v: Partial<Material>) =>
    update({
      ...draft,
      materials: materials.map((m, j) => (i === j ? { ...m, ...v } : m)),
    });
  const duplicate =
    new Set(materials.map((m) => m.name.trim().toLowerCase())).size !==
    materials.length;
  const valid = !!(
    date &&
    draft.asOf &&
    draft.source.trim() &&
    counts &&
    !counts.overflow &&
    !duplicate &&
    materials.every((m) => m.name.trim())
  );
  async function publish() {
    if (!valid || !counts || pending) return;
    setPending(true);
    try {
      await post('plan', {
        date,
        meal,
        menu: recipe.dish.trim(),
        servings: counts.planned,
        forecast: counts.forecast,
        batch: s.batch!,
        buffer: s.buffer,
        source: draft.source.trim() + ' · ' + draft.asOf,
        needs: ingredients,
      });
    } finally {
      setPending(false);
    }
  }
  return (
    <div className="cplan">
      <section className="panel">
        <div className="meal-pick">
          <label>
            Day
            <select
              value={Math.floor(idx / 4)}
              onChange={(e) => focus(Number(e.target.value) * 4 + (idx % 4))}
            >
              {weekdays.map((day, i) => (
                <option key={day} value={i}>
                  {day}
                </option>
              ))}
            </select>
          </label>
          <label>
            Meal
            <select
              value={idx % 4}
              onChange={(e) =>
                focus(Math.floor(idx / 4) * 4 + Number(e.target.value))
              }
            >
              {meals.map((m, i) => (
                <option key={m} value={i}>
                  {m}
                </option>
              ))}
            </select>
          </label>
        </div>
        <h2>{s.dish || 'Add dish'}</h2>
        <small>
          {date || 'Choose Monday'} ·{' '}
          {counts ? fmt(counts.planned) + ' plates' : 'Check attendance'}
        </small>
        <details className="fold">
          <summary>Week, dates and sources</summary>
          <Link className="underline" to="?tool=kpr">
            KPRIET sample menu
          </Link>
          {demo && (
            <details>
              <summary>Student response</summary>
              <Student {...props} />
            </details>
          )}
          <Guide />
          {demo &&
            materials[7]?.name === 'Guava' &&
            materials[6]?.name === 'Banana' && (
              <details className="ng-help">
                <summary>Fruit snack · try guava</summary>
                <p>
                  Guava scores 90 for fibre per 100 g in the produce catalogue.
                  Apple scores 40. The planner shows budget and nutrition
                  separately.
                </p>
                <p>
                  Switch the original single-fruit banana snacks to 100 g of
                  guava. Check the cost before publishing. Other meals stay
                  unchanged.
                </p>
                <div className="row">
                  {(['guava', 'mixed'] as const).map((mode) => (
                    <button
                      key={mode}
                      type="button"
                      onClick={() =>
                        update({
                          ...draft,
                          services: fruitSnacks(services, mode),
                        })
                      }
                    >
                      {mode === 'guava'
                        ? 'Use guava every day'
                        : 'Restore fruit rotation'}
                    </button>
                  ))}
                </div>
              </details>
            )}
          <WeekView
            services={services}
            list={list}
            demo={demo}
            source={draft.source}
            asOf={draft.asOf}
          />
          <div className="row">
            <button
              onClick={() => {
                const records = services.map((slot, i) => ({
                  day: dateOf(monday, i),
                  meal: meals[i % 4],
                  recipe: slot,
                  attendance: { yes: responses[i].yes, no: responses[i].no },
                  comparison: list[i],
                }));
                const href = URL.createObjectURL(
                  new Blob(
                    [
                      JSON.stringify(
                        {
                          demo,
                          monday,
                          asOf: draft.asOf,
                          source: draft.source,
                          materials,
                          records,
                          summary,
                        },
                        null,
                        2,
                      ),
                    ],
                    { type: 'application/json' },
                  ),
                );
                const a = document.createElement('a');
                a.href = href;
                a.download = 'menu-' + (monday || 'draft') + '.json';
                a.click();
                setTimeout(() => URL.revokeObjectURL(href), 1000);
              }}
            >
              Export week
            </button>
          </div>
          <div className="grid2">
            <label>
              Week starting Monday
              <input
                type="date"
                value={monday}
                onChange={(e) => update({ ...draft, monday: e.target.value })}
              />
            </label>
            <label>
              Inputs dated
              <input
                type="date"
                value={draft.asOf}
                onChange={(e) => update({ ...draft, asOf: e.target.value })}
              />
            </label>
          </div>
          <label>
            Source of prices, recipes and nutrients
            <input
              value={draft.source}
              maxLength={88}
              onChange={(e) => update({ ...draft, source: e.target.value })}
            />
          </label>
          {!date && <p>Choose a Monday to date the services.</p>}
          <div className="scroll" tabIndex={0}>
            <table className="calendar">
              <thead>
                <tr>
                  <th>Day</th>
                  {meals.map((m) => (
                    <th key={m}>{m}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {weekdays.map((day, i) => (
                  <tr key={day}>
                    <th>{day}</th>
                    {meals.map((m, j) => {
                      const k = i * 4 + j,
                        slot = services[k];
                      return (
                        <td key={m}>
                          <button
                            aria-pressed={k === idx}
                            onClick={() => focus(k)}
                          >
                            {slot.dish || 'Add meal'}
                            <small>
                              {list[k]?.counts.overflow
                                ? 'Over capacity'
                                : list[k]
                                  ? fmt(list[k]!.counts.planned) + ' plates'
                                  : 'Incomplete'}
                            </small>
                            <span className="sr-only">
                              {day} {m}
                            </span>
                          </button>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <button
            onClick={() => {
              if (
                confirm(
                  'Replace the other six ' +
                    meal.toLowerCase() +
                    ' services with this recipe and its attendance settings?',
                )
              )
                update({
                  ...draft,
                  services: services.map((slot, k) =>
                    k % 4 === idx % 4 ? s : slot,
                  ),
                });
            }}
          >
            Repeat {meal.toLowerCase()} for 7 days
          </button>
          <button
            onClick={() => {
              if (
                confirm(
                  'Replace the other 27 slots with this recipe and its attendance settings?',
                )
              )
                update({ ...draft, services: services.map(() => s) });
            }}
          >
            Copy this service to all slots
          </button>
        </details>
        <details className="fold">
          <summary>Attendance and batch size</summary>
          <small>
            {responses[idx].yes} confirmed · {responses[idx].no} away
          </small>
          {props.carry?.meal === meal && (
            <div className="notice">
              <p>
                Prior demand · {props.carry.demand} for {props.carry.menu}.
                Confirm this is a comparable service before replacing the oldest
                count.
              </p>
              <button
                onClick={() =>
                  change({
                    previous: [...s.previous.slice(1), props.carry!.demand],
                  })
                }
              >
                Use prior count and recalculate
              </button>
            </div>
          )}
          {responses[idx].preferences.length > 0 && (
            <p>Dish requests · {responses[idx].preferences.join(', ')}</p>
          )}
          <div className="grid2">
            {field('Extra confirmations', s.confirmed, (n) =>
              change({ confirmed: n }),
            )}
            {field('Additional leave', s.away, (n) => change({ away: n }))}
            {field('Event guests', s.guests, (n) => change({ guests: n }))}
            {field('Buffer %', s.buffer, (n) => change({ buffer: n }), 100)}
            {field('Service capacity', s.capacity, (n) =>
              change({ capacity: n }),
            )}
            {field('Batch size', s.batch, (n) => change({ batch: n }))}
          </div>
          <details>
            <summary>Past attendance · comparable services</summary>
            <p>
              Use similar weekdays or holidays. Leave unavailable readings
              blank.
            </p>
            <div className="grid2">
              {s.previous.map((v, i) => (
                <div key={i}>
                  {field('Past count ' + (i + 1), v, (n) =>
                    change({
                      previous: s.previous.map((u, j) => (i === j ? n : u)),
                    }),
                  )}
                </div>
              ))}
            </div>
          </details>
          <small>
            Forecast = max(confirmed, median − leave) + guests, then buffer
          </small>{' '}
          {counts && (
            <p className="notice">
              {fmt(counts.forecast)} expected → {fmt(counts.planned)} planned{' '}
              {counts.overflow > 0
                ? ' · exceeds capacity by ' + counts.overflow
                : ''}
            </p>
          )}
        </details>
        <details className="fold">
          <summary>Recipe, prices and stock</summary>
          <label>
            Dish
            <input
              maxLength={65}
              value={s.dish}
              onChange={(e) => change({ dish: e.target.value })}
            />
          </label>
          <small>Raw edible g / plate · Stock for this meal</small>{' '}
          {s.parts.map((part, i) => {
            const edit = (p: Partial<typeof part>) =>
              change({
                parts: s.parts.map((x, j) => (i === j ? { ...part, ...p } : x)),
              });
            return (
              <div className="ingredient" key={i}>
                <label>
                  Ingredient {i + 1}
                  <select
                    value={part.item}
                    onChange={(e) => edit({ item: Number(e.target.value) })}
                  >
                    {materials.map((m, j) => (
                      <option key={j} value={j}>
                        {m.name || 'Crop ' + (j + 1)}
                      </option>
                    ))}
                  </select>
                </label>
                {field('Grams per plate', part.g, (n) => edit({ g: n }), 5000)}
                <button
                  disabled={s.parts.length === 1}
                  aria-label={'Remove ingredient ' + (i + 1)}
                  onClick={() =>
                    change({ parts: s.parts.filter((_, j) => j !== i) })
                  }
                >
                  Remove
                </button>
              </div>
            );
          })}
          <button
            disabled={materials.length <= s.parts.length}
            onClick={() =>
              change({
                parts: [
                  ...s.parts,
                  {
                    item: materials.findIndex(
                      (_, j) => !s.parts.some((x) => x.item === j),
                    ),
                    g: null,
                  },
                ],
              })
            }
          >
            Add ingredient
          </button>
          <h3>Shared crop data</h3>
          <p>
            Prices per purchased kg. Nutrients per 100 g raw edible portion.
          </p>
          {materials.map((m, i) => (
            <details key={i} open={!demo && i === 0 ? true : undefined}>
              <summary>
                {m.name || 'Crop ' + (i + 1)} · {rupees(m.price)} / kg
              </summary>
              <div className="grid2">
                <label>
                  Crop name
                  <input
                    maxLength={40}
                    value={m.name}
                    onChange={(e) => setMaterial(i, { name: e.target.value })}
                  />
                </label>
                {field('₹ per kg', m.price, (n) =>
                  setMaterial(i, { price: n }),
                )}
                {field('Stock kg', m.stock, (n) =>
                  setMaterial(i, { stock: n }),
                )}
                {field(
                  'Yield %',
                  m.yieldPct,
                  (n) => setMaterial(i, { yieldPct: n }),
                  100,
                )}
                {field('Energy kcal', m.kcal, (n) =>
                  setMaterial(i, { kcal: n }),
                )}
                {field('Protein g', m.protein, (n) =>
                  setMaterial(i, { protein: n }),
                )}
                {field('Fibre g', m.fibre, (n) => setMaterial(i, { fibre: n }))}
              </div>
            </details>
          ))}
          <button
            disabled={materials.length >= 30}
            onClick={() =>
              update({
                ...draft,
                materials: [
                  ...materials,
                  {
                    name: '',
                    price: null,
                    yieldPct: null,
                    stock: null,
                    kcal: null,
                    protein: null,
                    fibre: null,
                  },
                ],
              })
            }
          >
            New crop
          </button>
          {duplicate && <p>Use a distinct name for each crop.</p>}
          <label>
            Approved swaps for ingredient 1
            <input
              placeholder="Crop names, separated by commas"
              value={s.swap}
              onChange={(e) => change({ swap: e.target.value })}
            />
          </label>
        </details>
      </section>
      <section className="panel">
        <h2 id="compare-service">Compare menus</h2>
        <details>
          <summary>Swap rules and costs</summary>
          <ul>
            <li>Lowest cost · Equal weight</li>
            <li>Same or higher protein and fibre</li>
            <li>Check dietary restrictions</li>
            <li>Same portions, prices and yields</li>
            <li>Ingredients before stock · No labour or fuel</li>
            <li>Changes before rounding</li>
          </ul>
        </details>{' '}
        <details>
          <summary>Budget and nutrition targets</summary>
          <ScoreGuide />
          <div className="grid2">
            {field('Budget ₹ per plate', s.budget, (n) =>
              change({ budget: n }),
            )}
            {field('Protein target g', s.proteinGoal, (n) =>
              change({ proteinGoal: n }),
            )}
            {field('Fibre target g', s.fibreGoal, (n) =>
              change({ fibreGoal: n }),
            )}
          </div>
        </details>
        {a ? (
          <>
            <p>
              {a.suggestion === s.dish ? 'Keep this recipe.' : a.suggestion}
            </p>
            <div className="scroll compare" tabIndex={0}>
              <table>
                <thead>
                  <tr>
                    <th>Per plate</th>
                    <th>Current</th>
                    <th>Proposed</th>
                    <th>Change</th>
                  </tr>
                </thead>
                <tbody>
                  {(['cost', 'grams', 'kcal', 'protein', 'fibre'] as const).map(
                    (key, i) => (
                      <tr key={key}>
                        <th>
                          {
                            [
                              '₹ / plate',
                              'Raw g',
                              'kcal',
                              'Protein g',
                              'Fibre g',
                            ][i]
                          }
                        </th>
                        <td>
                          {(key === 'cost' ? rupees : fmt)(a.before[key])}
                        </td>
                        <td>{(key === 'cost' ? rupees : fmt)(a.after[key])}</td>
                        <td>
                          {(key === 'cost' ? rupees : fmt)(
                            a.after[key] - a.before[key],
                          )}
                        </td>
                      </tr>
                    ),
                  )}
                  {(['nutrition', 'cost'] as const).map((key) => {
                    const l = scoreBefore?.[key] ?? null,
                      r = scoreAfter?.[key] ?? null;
                    return (
                      <tr key={key}>
                        <th>
                          {key === 'nutrition'
                            ? 'Protein & fibre %'
                            : 'Budget fit %'}
                        </th>
                        <td>{fmt(l)}</td>
                        <td>{fmt(r)}</td>
                        <td>{fmt(l == null || r == null ? null : r - l)}</td>
                      </tr>
                    );
                  })}
                  {summary && (
                    <>
                      <tr>
                        <th colSpan={4}>
                          Weekly average · {fmt(summary.servings)} plates
                        </th>
                      </tr>
                      {(
                        ['cost', 'grams', 'kcal', 'protein', 'fibre'] as const
                      ).map((key, i) => (
                        <tr key={key}>
                          <th>
                            {
                              [
                                '₹ / plate',
                                'Raw g',
                                'kcal',
                                'Protein g',
                                'Fibre g',
                              ][i]
                            }
                          </th>
                          <td>
                            {(key === 'cost' ? rupees : fmt)(
                              summary.before[key],
                            )}
                          </td>
                          <td>
                            {(key === 'cost' ? rupees : fmt)(
                              summary.after[key],
                            )}
                          </td>
                          <td>
                            {(key === 'cost' ? rupees : fmt)(
                              summary.after[key] - summary.before[key],
                            )}
                          </td>
                        </tr>
                      ))}
                      <tr>
                        <th>Whole week ₹</th>
                        <td>{rupees(summary.before.weekly)}</td>
                        <td>{rupees(summary.after.weekly)}</td>
                        <td>
                          {rupees(summary.after.weekly - summary.before.weekly)}
                        </td>
                      </tr>
                    </>
                  )}
                </tbody>
              </table>
            </div>
            {summary && (
              <details>
                <summary>Suggested changes this week</summary>
                {!list.some((x, i) => x?.suggestion !== services[i].dish) && (
                  <p>No qualifying swaps. Keep the current menu.</p>
                )}
                {list.map(
                  (x, i) =>
                    x &&
                    x.suggestion !== services[i].dish && (
                      <p key={i}>
                        {weekdays[Math.floor(i / 4)]} · {meals[i % 4]} ·{' '}
                        {x.suggestion}
                      </p>
                    ),
                )}
              </details>
            )}
            {!summary && (
              <p>Complete all 28 services within capacity for weekly totals.</p>
            )}
            <label>
              Recipe to share
              <select
                value={String(proposed)}
                onChange={(e) => choose(e.target.value === 'true')}
              >
                <option value="false">Current</option>
                <option value="true">Proposed</option>
              </select>
            </label>
            <details>
              <summary>Crop needs · {meal}</summary>
              {ingredients.map((n) => (
                <p key={n.crop}>
                  <strong>
                    {n.crop} · {fmt(n.kg)} kg
                  </strong>{' '}
                  after {fmt(n.stock)} kg stock at {n.yieldPct}% yield
                </p>
              ))}
            </details>
          </>
        ) : (
          <p>
            Complete all selected crop values, unique ingredients, positive
            grams, yield, capacity, batch and whole attendance counts.
          </p>
        )}
        {!valid && (
          <p role="status">
            Confirm dates, source, recipe and capacity to publish.
          </p>
        )}
        <button
          className="primary"
          disabled={!valid || pending}
          onClick={() => void publish()}
        >
          Publish service
        </button>
      </section>
    </div>
  );
}
