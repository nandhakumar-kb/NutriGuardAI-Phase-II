import { useState } from 'react';
import {
  weekScore,
  weeklySummary,
  weekdays,
  meals,
  type analyse,
  type Service,
} from './plan';
import { rupees, fmt } from './market';
import './insights.css';

export function Guide() {
  return (
    <details className="ng-help">
      <summary>What should I enter?</summary>
      <dl>
        <dt>Menu and source</dt>
        <dd>
          Choose the Monday, day and meal. Name the kitchen record or invoice
          and its date. Replace every example value before using a real plan.
        </dd>
        <dt>Diners</dt>
        <dd>
          Enter previous counts for similar meals. Subtract leave from the
          historical median only. Use the higher of that estimate and confirmed
          diners, then add guests. Extra confirmations exclude student votes
          already counted.
        </dd>
        <dt>Buffer and capacity</dt>
        <dd>
          A 5% buffer adds five portions per hundred. Capacity limits the whole
          service. Batch size limits one cooking run.
        </dd>
        <dt>Ingredients</dt>
        <dd>
          Grams are edible weight per plate. Yield is the usable percentage
          after trimming. Stock is raw kg available for this service. Enter the
          price per purchased kg and nutrients per 100 edible grams. Leave
          unknown values blank.
        </dd>
        <dt>Alternatives</dt>
        <dd>
          List approved substitutes for the first ingredient. The planner keeps
          grams fixed and checks for lower cost with no loss of protein or
          fibre. Check allergies separately.
        </dd>
      </dl>
    </details>
  );
}
type WeekProps = {
  services: Service[];
  list: ReturnType<typeof analyse>[];
  demo: boolean;
  source: string;
  asOf: string;
};
export function WeekView({ services, list, demo, source, asOf }: WeekProps) {
  const [day, setDay] = useState(0);
  const summary = weeklySummary(list);
  const before = weekScore(services, list, 'before'),
    after = weekScore(services, list, 'after');
  if (!summary)
    return (
      <p className="notice">
        Weekly totals need valid recipes and sufficient capacity for all 28
        services.
      </p>
    );
  return (
    <section className="ng-view" aria-label="Weekly overview">
      <div className="ng-hero">
        <img src="/phase-ii/meal.jpg" alt="" />
        <div>
          <small>{demo ? 'Example week · editable' : 'Weekly estimate'}</small>
          <h3>{fmt(summary.servings)} servings</h3>
          <span>
            {source.trim() || 'Missing source'} · {asOf || 'Missing date'}
          </span>
        </div>
      </div>
      <div className="ng-pair">
        {(['before', 'after'] as const).map((side) => {
          const score = side === 'before' ? before : after;
          return (
            <div key={side}>
              <strong>{side === 'before' ? 'Current' : 'Alternative'}</strong>
              <b>{rupees(summary[side].weekly)}</b>
              <span>{rupees(summary[side].cost)} / serving</span>
              {score ? (
                <>
                  <h3>{score.total.toFixed(1)} / 100</h3>
                  {(
                    [
                      ['Budget', score.cost, 40],
                      ['Protein', score.protein, 30],
                      ['Fibre', score.fibre, 30],
                    ] as const
                  ).map(([label, n, max]) => (
                    <label key={label}>
                      {label} {n.toFixed(1)} / {max}
                      <progress max={max} value={n} />
                    </label>
                  ))}
                  <span>{score.over} of 28 services over budget</span>
                </>
              ) : (
                <p>Set all 28 meal targets to score the week.</p>
              )}
            </div>
          );
        })}
      </div>
      <p>
        <strong>
          {rupees(summary.before.weekly - summary.after.weekly)} estimated
          weekly ingredient saving
        </strong>{' '}
        · excludes labour, fuel and delivery.
      </p>
      <details>
        <summary>How to read these scores</summary>
        <p>
          For each service, budget earns up to 40 points for staying under the
          limit. Above it, multiply 40 by budget divided by cost. Protein and
          fibre earn up to 30 each based on grams divided by target. We average
          the scores by planned servings, including snacks. This measures fit to
          group targets, not dietary adequacy.
        </p>
      </details>
      <label>
        Explore the menu
        <select value={day} onChange={(e) => setDay(Number(e.target.value))}>
          {weekdays.map((d, i) => (
            <option value={i} key={d}>
              {d}
            </option>
          ))}
        </select>
      </label>
      {list.slice(day * 4, day * 4 + 4).map(
        (a, i) =>
          a && (
            <div className="ng-meal" key={i}>
              <strong>
                {meals[i]} · {fmt(a.counts.planned)}
              </strong>
              <span>
                {services[day * 4 + i].dish}
                {a.suggestion !== services[day * 4 + i].dish
                  ? ' → ' + a.suggestion
                  : ''}
              </span>
              <span>
                {rupees(a.before.cost)} → {rupees(a.after.cost)}
              </span>
            </div>
          ),
      )}
    </section>
  );
}
