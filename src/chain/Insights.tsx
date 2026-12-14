import { ScoreGuide } from '../features/hostel/ScoreGuide';
import { useState } from 'react';
import {
  weekScore,
  scaleWeek,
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
      {demo && <CampusEstimate list={list} services={services} />}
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
                  {(['nutrition', 'protein', 'fibre', 'cost'] as const).map(
                    (key, i) => {
                      const n = score[key];
                      return (
                        <label key={key}>
                          {
                            [
                              'Protein & fibre',
                              'Protein',
                              'Fibre',
                              'Budget fit',
                            ][i]
                          }{' '}
                          {n == null ? '· target missing' : n.toFixed(1) + '%'}
                          {n != null && <progress max={100} value={n} />}
                        </label>
                      );
                    },
                  )}
                  {score.over != null && (
                    <span>{score.over} of 28 services over budget</span>
                  )}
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
        <ScoreGuide />
        <p>
          Weekly percentages weight each service by planned portions, including
          snacks.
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

function CampusEstimate({
  list,
  services,
}: Pick<WeekProps, 'list' | 'services'>) {
  const [people, setPeople] = useState('4000');
  const [rate, setRate] = useState('100');
  const [buffer, setBuffer] = useState('0');
  const q =
    buffer === ''
      ? null
      : scaleWeek(list, Number(people), Number(rate), Number(buffer));
  const exceed =
    q &&
    services.filter((s) => s.capacity !== null && s.capacity < q.planned)
      .length;
  return (
    <details className="ng-help">
      <summary>Try a 4,000-student campus</summary>
      <p>
        What if the same share attends every meal? Uses the recipes above across
        28 services. This example does not change meal records, votes or orders.
      </p>
      <div className="grid2">
        <label>
          Student estimate
          <input
            type="number"
            min="1"
            max="100000"
            value={people}
            onChange={(e) => setPeople(e.target.value)}
          />
        </label>
        <label>
          Attendance %
          <input
            type="number"
            min="1"
            max="100"
            value={rate}
            onChange={(e) => setRate(e.target.value)}
          />
        </label>
        <label>
          Extra portions %
          <input
            type="number"
            min="0"
            max="100"
            value={buffer}
            onChange={(e) => setBuffer(e.target.value)}
          />
        </label>
      </div>
      {q ? (
        <div aria-live="polite">
          <p>
            {fmt(q.expected)} expected · {fmt(q.planned)} planned per service.
            Each day needs {fmt(q.planned * 3)} main meal plates and{' '}
            {fmt(q.planned)} snacks.
          </p>
          <div className="ng-pair">
            <div>
              Current week<b>{rupees(q.before)}</b>
            </div>
            <div>
              Alternative week<b>{rupees(q.after)}</b>
            </div>
          </div>
          <p>
            Estimated difference {rupees(q.before - q.after)}. These are partial
            ingredient costs. With equal counts at every service, the score for
            each plate stays the same.
          </p>
          {exceed ? (
            <p className="notice">
              Capacity exceeded in {exceed} services. This is a cost estimate
              only. Verify each kitchen’s capacity before scheduling.
            </p>
          ) : null}
        </div>
      ) : (
        <p>
          Enter a whole headcount, attendance from 1 to 100% and buffer from 0
          to 100%.
        </p>
      )}
    </details>
  );
}
