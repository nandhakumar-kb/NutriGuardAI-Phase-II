import { useState } from 'react';
import { rows, type Props, type Review } from './contract';
import { service, followUp, validReview } from './service';
import { fmt } from './market';

export function Kitchen({ actor, events, post, demo }: Props) {
  const { p, items, lots, cooked, ready, review, next, remaining } =
    service(events);
  if (!p) return <p className="panel">Publish a service in Plan first.</p>;
  return (
    <section className="panel">
      <small>
        {p.date} · {p.meal}
      </small>
      <h2>{p.menu}</h2>
      <p>
        Stock has already been deducted. Only accepted, in-date deliveries count
        toward the remaining need.
      </p>
      <div className="scroll" tabIndex={0}>
        <table>
          <caption>Delivery check · kg</caption>
          <thead>
            <tr>
              {['Crop', 'Stock', 'Need', 'Accepted', 'Action'].map((x) => (
                <th key={x}>{x}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {items.map((i) => (
              <tr key={i.crop}>
                <th>{i.crop}</th>
                <td>{fmt(i.stock)}</td>
                <td>{fmt(i.kg)}</td>
                <td>{fmt(i.accepted)}</td>
                <td>
                  {i.balance < 0
                    ? 'Find ' + fmt(-i.balance) + ' more'
                    : i.balance > 0
                      ? 'Carry ' + fmt(i.balance) + ' forward'
                      : 'Covered'}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="notice">
        <strong>
          {fmt(cooked)} of {fmt(p.servings)} cooked
        </strong>{' '}
        · up to {p.batch} per batch
        <progress
          aria-label="Cooked portions"
          max={p.servings}
          value={cooked}
        />
        {review
          ? 'Service closed.'
          : remaining === 0
            ? 'All batches complete. Open Review.'
            : !ready
              ? 'Check Market for a fallback supplier. Unfilled needs block cooking.'
              : 'Check the batch quantity before recording it.'}
      </div>
      {ready && (demo || actor.role === 'cook') && (
        <form
          key={cooked}
          onSubmit={(e) => {
            e.preventDefault();
            void post('batch', {
              servings: Number(new FormData(e.currentTarget).get('count')),
              lots,
            });
          }}
          className="row"
        >
          <label>
            Batch portions
            <input
              type="number"
              name="count"
              defaultValue={next}
              min={1}
              required
              max={next}
            />
          </label>
          <button className="primary">Record batch</button>
        </form>
      )}
      <ol>
        {rows(events, 'batch').map((e, i) => (
          <li key={e.id}>
            Batch {i + 1} · {e.data.servings} portions · {e.actor} ·{' '}
            {e.data.lots.join(', ') || 'Existing stock'}
          </li>
        ))}
      </ol>
    </section>
  );
}
const fields: [keyof Review, string][] = [
  ['served', 'Served'],
  ['short', 'Unfilled requests'],
  ['pan', 'Pan discard (kg)'],
  ['plate', 'Plate returns (kg)'],
  ['redistributed', 'Redistributed separately (kg)'],
  ['compost', 'Of discard, composted (kg)'],
];
export function Results({ actor, events, post, demo }: Props) {
  const { p, review: r, cooked } = service(events);
  const [error, setError] = useState('');
  if (!p || !cooked)
    return (
      <p className="panel">
        Record the first kitchen batch to unlock the service review.
      </p>
    );
  const example = [Math.min(1040, cooked), 0, 7, 6, 0, 2];
  if (!r)
    return (
      <section className="panel">
        <h2>Close the service</h2>
        <p>
          {cooked} cooked · {p.servings} planned. Weigh edible discard
          separately from food retained or redistributed. Enter zero only when
          observed. Closing stops further cooking.
        </p>
        {demo || actor.role === 'cook' ? (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const f = new FormData(e.currentTarget);
              const data = Object.fromEntries(
                fields.map(([k]) => [k, Number(f.get(k))]),
              ) as Review;
              if (!validReview(data, cooked)) {
                setError(
                  'Check servings and compost. Composted weight cannot exceed total discard.',
                );
                return;
              }
              if (confirm('Close this service? You cannot add more batches.'))
                void post('review', data);
            }}
          >
            <div className="grid2">
              {fields.map(([k, s], i) => (
                <label key={k}>
                  {s}
                  <input
                    type="number"
                    name={k}
                    min={0}
                    max={i === 0 ? cooked : 1000000}
                    step={i < 2 ? 1 : 0.001}
                    required
                    defaultValue={demo ? example[i] : undefined}
                  />
                </label>
              ))}
            </div>
            <p role="alert">{error}</p>
            <button className="primary">Close service</button>
          </form>
        ) : (
          <p>Waiting for the cook to record service.</p>
        )}
      </section>
    );
  const buffer = typeof p.buffer === 'number' ? p.buffer : 0;
  const a = followUp(r, buffer);
  return (
    <section className="panel">
      <small>{p.date} · Service closed</small>
      <h2>
        {fmt(r.served)} served · {r.short} unfilled
      </h2>
      <p>
        {cooked - r.served} cooked portions unserved. The attendance estimate
        differed from recorded demand by {fmt(Math.abs(a.demand - p.forecast))}.
      </p>
      <div className="grid2">
        <div className="notice">
          <strong>{fmt(a.waste)} kg discarded</strong>
          <br />
          {r.pan} kg pans + {r.plate} kg plates
          <br />
          {a.grams == null
            ? 'No serving denominator'
            : fmt(a.grams) + ' g per serving'}
        </div>
        <div className="notice">
          <strong>{fmt(r.redistributed)} kg redistributed</strong>
          <br />
          {r.compost} kg of discard composted. These records describe reported
          handling only.
        </div>
      </div>
      <h3>Next similar service</h3>
      <p>
        {a.demand} requests + {buffer}% buffer → {fmt(a.planned)} portions.{' '}
        {r.short
          ? 'Resolve shortages before reducing quantities.'
          : 'Review pan discard and plate feedback before adjusting portions.'}
      </p>
      <div className="scroll" tabIndex={0}>
        <table>
          <caption>
            Advance crop signal · before new stock and commitments
          </caption>
          <thead>
            <tr>
              <th>Crop</th>
              <th>Edible g / plate</th>
              <th>Gross kg</th>
            </tr>
          </thead>
          <tbody>
            {p.needs.map((n) => (
              <tr key={n.crop}>
                <th>{n.crop}</th>
                <td>{n.grams}</td>
                <td>
                  {fmt(
                    Math.ceil((a.planned * n.grams * 100) / n.yieldPct) / 1000,
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p>
        This is a demand scenario for farmer discussions. Confirm future
        attendance and actual stock before ordering.
      </p>
      {(demo || actor.role === 'student') && (
        <form
          className="grid2"
          onSubmit={(e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget);
            void post('feedback', {
              rating: Number(f.get('rating')),
              comment: String(f.get('comment')).trim(),
            });
          }}
        >
          <label>
            Meal rating out of 5
            <input type="number" name="rating" required min={1} max={5} />
          </label>
          <label>
            Comment · visible to the team
            <input
              name="comment"
              maxLength={70}
              placeholder="Avoid personal information"
            />
          </label>
          <button>Send feedback</button>
        </form>
      )}
      {rows(events, 'feedback').map((e) => (
        <p key={e.id}>
          {e.data.rating}/5 · {e.data.comment}
        </p>
      ))}
    </section>
  );
}
