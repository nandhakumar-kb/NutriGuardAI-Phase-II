import { service } from './service';
import Mandi from './Mandi';
import { download } from './device';
import { useState, type FormEvent } from 'react';
import { Truck, MapPin, CircleCheck, Store, Sprout } from 'lucide-react';
import { latestPlan, rows, type Props, type Entry } from './contract';
import {
  cropBalance,
  rounded,
  fmt,
  kg,
  rupees,
  shift,
  snapshots,
  routes,
  openLot,
  supply,
  matchLots,
  routeEconomics,
  processingRun,
  sameCrop,
} from './market';
import './market.css';

const pos = (form: FormData, key: string) => Number(form.get(key));
const str = (form: FormData, key: string) => String(form.get(key) ?? '').trim();
const field = (
  label: string,
  key: string,
  value?: number,
  max = 1000000,
  min = 0,
  step = '0.001',
) => (
  <label>
    {label}
    <input
      name={key}
      type="number"
      step={step}
      min={min}
      max={max}
      required
      defaultValue={value}
    />
  </label>
);
const title = (label: string, key: string, value?: string) => (
  <label>
    {label}
    <input
      name={key}
      type="text"
      required
      pattern=".*\S.*"
      maxLength={70}
      defaultValue={value}
    />
  </label>
);
const dates = (label: string, key: string, value?: string, min?: string) => (
  <label>
    {label}
    <input name={key} type="date" required defaultValue={value} min={min} />
  </label>
);

function submit(task: (form: FormData) => Promise<boolean>) {
  return async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const target = e.currentTarget;
    const button = target.querySelector('button');
    if (button?.disabled) return;
    if (button) button.disabled = true;
    try {
      if (await task(new FormData(target))) target.reset();
    } finally {
      if (button) button.disabled = false;
    }
  };
}
function History({ events, actor, demo, post }: Props) {
  const prices = rows(events, 'price').sort((a, b) =>
    a.data.date.localeCompare(b.data.date),
  );
  return (
    <details className="panel">
      <summary>Market prices · compare dates</summary>
      <p>
        Historical Koyambedu wholesale reports from the project handoff. These
        are not grower offers. Select a date to open the report.
      </p>
      <table>
        <caption>Chennai · November 2026 · ₹ per kg</caption>
        <thead>
          <tr>
            <th>Date</th>
            <th>Tomato</th>
            <th>Small onion</th>
          </tr>
        </thead>
        <tbody>
          {snapshots.map((s) => (
            <tr key={s.date}>
              <td>
                <a href={s.url} target="_blank" rel="noreferrer">
                  {s.date.slice(8)} Nov ↗
                </a>
              </td>
              <td>{s.tomato}</td>
              <td>{s.onion}</td>
            </tr>
          ))}
          <tr>
            <th>Change</th>
            <td>−40%</td>
            <td>+64.29%</td>
          </tr>
        </tbody>
      </table>
      <h3>Local observations</h3>
      {!prices.length && (
        <p>
          No dated observations yet. Record a price for the same grade and
          market each time.
        </p>
      )}
      {prices.map(({ id, data: d }, i) => {
        const prev = prices
          .slice(0, i)
          .reverse()
          .find(
            (r) =>
              sameCrop(r.data.crop, d.crop) &&
              sameCrop(r.data.location, d.location) &&
              r.data.date < d.date,
          )?.data;
        const diff = prev ? shift(prev.price, d.price) : null;
        return (
          <div className="mk-line" key={id}>
            <b>
              {d.crop} · {d.location} · {d.date}
            </b>
            <span>
              {rupees(d.price)}/kg{' '}
              {diff !== null &&
                ' · ' +
                  (diff > 0 ? '+' : '') +
                  fmt(diff) +
                  '% vs ' +
                  prev!.date}
            </span>
            <small>{d.source}</small>
          </div>
        );
      })}
      {!rows(events, 'review').length &&
        (demo || actor.role === 'farmer' || actor.role === 'manager') && (
          <form
            className="mk-form"
            onSubmit={submit((f) =>
              post('price', {
                crop: str(f, 'crop'),
                date: str(f, 'date'),
                price: pos(f, 'price'),
                location: str(f, 'location'),
                source: str(f, 'source'),
              }),
            )}
          >
            {title('Crop', 'crop')}
            {title('Market and grade', 'location')}
            {dates('Quote date', 'date')}
            {field('₹ per kg', 'price', undefined, 1000000, 0.01, '.01')}
            {title('Source or reference', 'source')}
            <button>Save observation</button>
          </form>
        )}
    </details>
  );
}

function ProcessorEstimate({
  rawKg,
  price,
  demo,
}: {
  rawKg: number;
  price: number;
  demo: boolean;
}) {
  const [result, setResult] = useState<
    ReturnType<typeof processingRun> | undefined
  >();
  return (
    <details>
      <summary>Estimate processing costs</summary>
      <p>
        Use {kg(rawKg)} at {rupees(price)}/kg. Estimate finished weight
        including added ingredients. Enter costs in rupees.{' '}
        {demo && 'Example figures only.'} This calculation stays on this screen.
      </p>
      <form
        className="mk-form"
        onChange={() => setResult(undefined)}
        onSubmit={(e) => {
          e.preventDefault();
          const f = new FormData(e.currentTarget);
          setResult(
            processingRun(
              rawKg,
              price,
              pos(f, 'output'),
              pos(f, 'size'),
              pos(f, 'process'),
              pos(f, 'pack'),
              pos(f, 'shipping'),
              pos(f, 'sell'),
            ),
          );
        }}
      >
        {field('Finished kg', 'output', demo ? 21 : undefined, 1000000, 0.001)}
        {field(
          'Grams per pack',
          'size',
          demo ? 250 : undefined,
          1000000,
          1,
          '1',
        )}
        {field(
          'Other inputs and labour ₹',
          'process',
          demo ? 400 : undefined,
          1000000,
          0,
          '.01',
        )}
        {field(
          'Packaging ₹/pack',
          'pack',
          demo ? 5 : undefined,
          1000000,
          0,
          '.01',
        )}
        {field(
          'Delivery and fees ₹',
          'shipping',
          demo ? 150 : undefined,
          1000000,
          0,
          '.01',
        )}
        {field(
          'Selling ₹/pack',
          'sell',
          demo ? 22 : undefined,
          1000000,
          0.01,
          '.01',
        )}
        <button>Calculate pack cost</button>
        {result === null && (
          <p role="alert">Enter enough finished weight for one full pack.</p>
        )}
        {result && (
          <p role="status">
            {fmt(result.packs)} full packs · {fmt(result.remainingGrams)} g
            unpacked. Raw produce costs {rupees(result.cropCost)}. Total cost{' '}
            {rupees(result.cost)} or {rupees(result.perPack)}/pack. Estimated
            margin {rupees(result.margin)} if every full pack sells. No value
            assigned to unpacked product.
          </p>
        )}
      </form>
    </details>
  );
}

function LotCard({
  lot,
  device,
  actor,
  events,
  post,
  demo,
}: Props & { lot: Entry<'lot'> }) {
  const d = lot.data,
    plan = latestPlan(events),
    free = openLot(events, lot);
  const matching = plan?.needs.find((n) => sameCrop(n.crop, d.crop));
  const inWindow = plan && d.ready <= plan.date && d.expiry >= plan.date;
  const farmer = demo || (actor.role === 'farmer' && lot.actor === actor.name);
  const processor = demo || actor.role === 'processor';
  const closed = rows(events, 'review').length > 0;
  const [problem, setProblem] = useState({ id: '', text: '' });
  const own = routes(events).filter((r) => r.lot.id === lot.id);
  const margin = routeEconomics(d.price, d.cost, d.freight, free);
  const now = new Date().toLocaleDateString('sv-SE', {
    timeZone: 'Asia/Kolkata',
  });
  const stale = now > d.expiry;
  const offer = (buyer: 'hostel' | 'processor') => {
    const hosted = buyer === 'hostel';
    const existing = own.find(
      (r) =>
        !r.order &&
        r.quote.data.buyer === buyer &&
        (demo || actor.name === r.quote.actor),
    );
    if (existing || free <= 0) return null;
    const suggested = hosted ? Math.min(100, free) : Math.min(50, free);
    return (
      <form
        className="mk-form"
        onSubmit={submit((f) =>
          post('quote', {
            lot: lot.id,
            buyer,
            kg: pos(f, 'qty'),
            price: pos(f, 'price'),
          }),
        )}
      >
        {field(
          hosted ? 'Hostel offer · kg' : 'Processor capacity · kg',
          'qty',
          demo ? suggested : undefined,
          free,
          0.001,
        )}
        {field(
          'Offer ₹/kg',
          'price',
          demo && !hosted ? 9 : d.price,
          1000000,
          0.01,
          '.01',
        )}
        {!hosted && (
          <label className="mk-check">
            <input required type="checkbox" defaultChecked={demo} /> Grade,
            timing and collection agreed for processing.
          </label>
        )}
        <button className={hosted ? 'primary' : ''}>
          {hosted ? 'Send hostel quote' : 'Send processor quote'}
        </button>
      </form>
    );
  };
  return (
    <section className="panel">
      <div className="row">
        <Sprout aria-hidden />
        <h3>
          {d.crop} · {d.farm}
        </h3>
        <span className="mk-tag">{kg(free)} unbooked</span>
      </div>
      <p>
        <MapPin aria-hidden size={16} /> {d.location} · {d.ready} to {d.expiry}{' '}
        · {lot.id}
      </p>
      {d.grower && d.planted && (
        <p>
          Grower {d.grower} · planted {d.planted}
        </p>
      )}
      <div className="mk-metrics">
        <span>
          Eligible<b>{kg(d.kg)}</b>
        </span>
        <span>
          Ask per kg<b>{rupees(d.price)}</b>
        </span>
        <span>
          Net per kg<b>{rupees(margin.net)}</b>
        </span>
        <span>
          Margin per kg<b>{rupees(margin.margin)}</b>
        </span>
      </div>
      <p>
        Ask less {rupees(d.freight)} freight per kg gives net. Subtract{' '}
        {rupees(d.cost)} production cost for margin.
      </p>
      {stale && (
        <p className="notice">Lot window has ended. Review records only.</p>
      )}
      {!matching && <p>No matching service request.</p>}
      {matching && !inWindow && (
        <p className="notice">Service date outside this lot’s availability.</p>
      )}
      {!closed &&
        farmer &&
        matching &&
        inWindow &&
        (!stale || demo) &&
        offer('hostel')}
      {!closed && processor && (!stale || demo) && offer('processor')}
      {own.map(({ quote, order, dispatch, receipt, payment, qty, invoice }) => {
        const hostel = quote.data.buyer === 'hostel';
        const allowed = demo || (hostel ? actor.role === 'manager' : farmer);
        const receiver =
          demo ||
          (hostel
            ? actor.role === 'store'
            : actor.role === 'processor' && quote.actor === actor.name);
        const payer = demo || (hostel ? actor.role === 'manager' : receiver);
        const sent = rows(events, 'sent').find(
          (e) => e.data.order === order?.id,
        );
        const cap = Math.min(free, quote.data.kg);
        const stats = routeEconomics(quote.data.price, d.cost, d.freight, qty);
        const gap = supply(events, d.crop).fallback;
        return (
          <article className="mk-trade" key={quote.id}>
            <div className="row">
              <Store aria-hidden size={19} />
              <h4>
                {hostel ? 'Hostel' : 'Processor'} · {quote.actor}
              </h4>
              <span className="mk-tag">
                {payment
                  ? device
                    ? 'Receipt confirmed locally'
                    : 'Payment logged'
                  : sent
                    ? 'Awaiting farmer confirmation'
                    : receipt
                      ? 'Received'
                      : dispatch
                        ? 'On the way'
                        : order
                          ? 'Booked'
                          : 'Quote only'}
              </span>
            </div>
            <p>
              {kg(quote.data.kg)} offered at {rupees(quote.data.price)}/kg ·
              margin {rupees(stats.margin)}/kg
            </p>
            {order && (
              <strong>
                Fixed booking rate · {rupees(quote.data.price)}/kg for {kg(qty)}
              </strong>
            )}
            {stats.margin !== null && stats.margin < 0 && (
              <p className="notice">Offer below production and freight cost.</p>
            )}
            {!hostel && (!receipt || receipt.data.accepted > 0) && (
              <ProcessorEstimate
                key={receipt?.id ?? order?.id ?? quote.id}
                rawKg={receipt?.data.accepted ?? (order ? qty : quote.data.kg)}
                price={quote.data.price}
                demo={demo}
              />
            )}
            {!order && cap === 0 && <p>This lot is fully reserved.</p>}
            {problem.id === quote.id && (
              <p role="alert" className="notice">
                {problem.text}
              </p>
            )}
            {!closed && !order && cap > 0 && allowed && (!stale || demo) && (
              <form
                className="mk-form"
                onSubmit={submit(async (f) => {
                  const requested = rounded(pos(f, 'base') + pos(f, 'extra'));
                  if (requested <= 0) {
                    setProblem({
                      id: quote.id,
                      text: 'Enter a positive firm quantity or top-up.',
                    });
                    return false;
                  }
                  if (requested > cap) {
                    setProblem({
                      id: quote.id,
                      text:
                        'Firm quantity and top-up together cannot exceed ' +
                        kg(cap) +
                        '.',
                    });
                    return false;
                  }
                  setProblem({ id: '', text: '' });
                  return post('order', {
                    quote: quote.id,
                    kg: pos(f, 'base'),
                    extra: pos(f, 'extra'),
                  });
                })}
              >
                {field(
                  'Firm kg',
                  'base',
                  demo || !hostel ? cap : Math.min(cap, gap) || undefined,
                  cap,
                  hostel ? 0 : 0.001,
                )}
                {hostel &&
                  field('Optional top-up kg', 'extra', 0, Math.min(cap, gap))}
                <p>
                  Combined limit {kg(cap)}.{' '}
                  {hostel
                    ? 'Open requirement ' +
                      kg(gap) +
                      '. Preserve existing agreements.'
                    : 'Reserve only uncommitted produce.'}
                </p>
                <button className="primary">
                  {hostel ? 'Confirm booking' : 'Confirm diversion'}
                </button>
              </form>
            )}
            {order && (
              <p>
                <b>
                  {kg(order.data.kg)} booked{' '}
                  {hostel && '+ ' + kg(order.data.extra) + ' top-up'}
                </b>{' '}
                · order {order.id} · planned margin {rupees(stats.totalMargin)}
              </p>
            )}
            {order && (device || demo) && (
              <button
                onClick={() =>
                  download('order-' + order.id, {
                    mode: demo ? 'Fictional example' : 'Local record only',
                    order: order.id,
                    bookedAt: order.at,
                    buyer: quote.data.buyer,
                    farm: d.farm,
                    crop: d.crop,
                    firmKg: order.data.kg,
                    topUpKg: order.data.extra,
                    pricePerKg: quote.data.price,
                    dispatchedKg: dispatch?.data.kg ?? null,
                    acceptedKg: receipt?.data.accepted ?? null,
                    rejectedKg: receipt?.data.rejected ?? null,
                    invoiceINR: invoice,
                    reportedINR: sent?.data.paid ?? null,
                    confirmedLocallyINR: payment?.data.paid ?? null,
                    bankVerified: false,
                  })
                }
              >
                Download order
              </button>
            )}
            {order && hostel && matching && qty > matching.kg && (
              <p className="notice">
                Booking exceeds the meal requirement. Confirm storage or discuss
                rescheduling before dispatch.
              </p>
            )}
            {!closed &&
              order &&
              !dispatch &&
              (demo || actor.role === 'driver') &&
              (!stale || demo) && (
                <form
                  className="mk-form"
                  onSubmit={submit((f) =>
                    post('dispatch', { order: order.id, kg: pos(f, 'sent') }),
                  )}
                >
                  {field(
                    'Dispatched kg',
                    'sent',
                    demo ? qty : undefined,
                    qty,
                    0.001,
                  )}
                  <p>
                    One trip per booking. Record any short shipment exactly.
                  </p>
                  <button className="primary">Record dispatch</button>
                </form>
              )}
            {dispatch && (
              <p>
                <Truck size={17} aria-hidden /> {kg(dispatch.data.kg)} sent ·{' '}
                {kg(rounded(qty - dispatch.data.kg))} unsent
              </p>
            )}
            {!closed && dispatch && !receipt && receiver && (
              <form
                className="mk-form"
                onSubmit={submit(async (f) => {
                  if (
                    rounded(pos(f, 'accepted') + pos(f, 'rejected')) !==
                    dispatch.data.kg
                  ) {
                    setProblem({
                      id: quote.id,
                      text:
                        'Accepted and rejected weights must add up to ' +
                        kg(dispatch.data.kg) +
                        '.',
                    });
                    return false;
                  }
                  setProblem({ id: '', text: '' });
                  return post('receipt', {
                    dispatch: dispatch.id,
                    accepted: pos(f, 'accepted'),
                    rejected: pos(f, 'rejected'),
                  });
                })}
              >
                {field(
                  'Accepted kg',
                  'accepted',
                  demo ? dispatch.data.kg : undefined,
                  dispatch.data.kg,
                )}
                {field(
                  'Rejected kg',
                  'rejected',
                  demo ? 0 : undefined,
                  dispatch.data.kg,
                )}
                <p>
                  Weigh both. Total must equal the shipment. Hold any unresolved
                  discrepancy for review.
                </p>
                <button className="primary">Accept delivery</button>
              </form>
            )}
            {receipt && (
              <p>
                <CircleCheck aria-hidden size={17} />{' '}
                {kg(receipt.data.accepted)} accepted ·{' '}
                {kg(receipt.data.rejected)} rejected · {rupees(invoice)} due on
                acceptance
              </p>
            )}
            {device &&
              order &&
              receipt &&
              !payment &&
              invoice !== null &&
              invoice > 0 && (
                <div className="notice">
                  <b>
                    {d.farm} · {rupees(invoice)} for {kg(receipt.data.accepted)}
                  </b>
                  <p>
                    Local record only. No transfer or bank verification. Never
                    enter a PIN or account details.
                  </p>
                  {!sent &&
                    (payer ? (
                      <button
                        onClick={() => {
                          if (
                            confirm(
                              'Record the full amount as sent outside this app? This does not move money.',
                            )
                          )
                            void post('sent', {
                              order: order.id,
                              paid: invoice,
                            });
                        }}
                      >
                        Report external payment
                      </button>
                    ) : (
                      <p>Waiting for the buyer to report payment.</p>
                    ))}
                  {sent &&
                    (farmer ? (
                      <button
                        onClick={() => {
                          if (
                            confirm(
                              'Has the farmer checked and received the full amount?',
                            )
                          )
                            void post('payment', {
                              order: order.id,
                              paid: sent.data.paid,
                            });
                        }}
                      >
                        Confirm farmer receipt
                      </button>
                    ) : (
                      <p>
                        Reported by {sent.actor}. Awaiting the farmer’s check.
                      </p>
                    ))}
                </div>
              )}
            {!device &&
              order &&
              receipt &&
              !payment &&
              invoice !== null &&
              invoice > 0 &&
              payer && (
                <form
                  className="mk-form"
                  onSubmit={submit((f) =>
                    post('payment', { order: order.id, paid: pos(f, 'paid') }),
                  )}
                >
                  {field(
                    'Paid ₹',
                    'paid',
                    demo ? invoice : undefined,
                    invoice,
                    0.01,
                    '.01',
                  )}
                  <p>One settlement record. This does not transfer money.</p>
                  <button className="primary">Record payment</button>
                </form>
              )}
            {payment && dispatch && invoice !== null && (
              <p>
                {device
                  ? 'Confirmed locally'
                  : demo
                    ? 'Simulated payment'
                    : 'Paid'}{' '}
                {rupees(payment.data.paid)} · unpaid{' '}
                {rupees(invoice - payment.data.paid)} · payment less freight on
                dispatched weight{' '}
                {rupees(payment.data.paid - dispatch.data.kg * d.freight)}.
              </p>
            )}
          </article>
        );
      })}
    </section>
  );
}

export default function Market(props: Props) {
  const { actor, demo, events, post } = props;
  const lots = rows(events, 'lot'),
    plan = latestPlan(events);
  const [filter, pick] = useState('');
  const [crop, selectCrop] = useState('');
  const crops = Array.from(
    new Map(
      [
        ...(plan?.needs.map((n) => n.crop) ?? []),
        ...lots.map((l) => l.data.crop),
        'Tomato',
        'Small onion',
        'Carrot',
        'Beans',
        'Peas',
        'Potato',
        'Spinach',
      ].map((c) => [c.trim().toLowerCase(), c]),
    ).values(),
  );
  const selected = crops.find((c) => sameCrop(c, crop)) ?? '';
  const stats = cropBalance(events, selected);
  const [error, notify] = useState('');
  const closed = rows(events, 'review').length > 0;
  const farm = !closed && (demo || actor.role === 'farmer');
  const tomato = plan?.needs.find((n) => sameCrop(n.crop, 'Tomato'))?.crop;
  return (
    <div className="mk">
      <section className="panel ng-view">
        <h3>Demand and supply</h3>
        <label>
          Choose a crop to order or list
          <select
            value={selected}
            onChange={(e) => {
              selectCrop(e.target.value);
              pick('');
            }}
          >
            <option value="">All crops</option>
            {crops.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </label>
        <p>
          {plan
            ? 'Service date · ' + plan.date
            : 'Publish one meal for a dated balance. All dates shown.'}
        </p>
        {plan && (
          <div className="supply-cards">
            {service(events)
              .items.filter((n) => !selected || sameCrop(n.crop, selected))
              .map((n) => {
                const status = supply(events, n.crop);
                return (
                  <article key={n.crop}>
                    <h3>{n.crop}</h3>
                    <span>
                      Need {kg(n.kg)} · Booked {kg(status.booked)} · Top-up{' '}
                      {kg(status.extra)}
                    </span>
                    <progress
                      aria-label={n.crop + ' accepted'}
                      max={Math.max(0.001, n.kg)}
                      value={Math.min(n.kg, n.accepted)}
                    />
                    <div>Accepted {kg(n.accepted)}</div>
                    <b
                      className={
                        n.balance < 0 ? 'text-rose-800' : 'text-emerald-800'
                      }
                    >
                      {n.balance < 0
                        ? kg(-n.balance) + ' short'
                        : n.balance > 0
                          ? kg(n.balance) + ' extra'
                          : 'Covered'}
                    </b>
                  </article>
                );
              })}
          </div>
        )}
        <details open={!plan || undefined}>
          <summary>Full crop balance and grower reports</summary>
          <div className="scroll ng-balance" tabIndex={0}>
            <table>
              <thead>
                <tr>
                  {[
                    'Crop',
                    'Need',
                    'Open lots (kg)',
                    'Booked',
                    'Top-up',
                    'Accepted',
                    'Kitchen balance',
                  ].map((h) => (
                    <th key={h}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {crops
                  .filter((c) =>
                    selected
                      ? sameCrop(c, selected)
                      : plan?.needs.some((n) => sameCrop(c, n.crop)) ||
                        lots.some((l) => sameCrop(c, l.data.crop)),
                  )
                  .map((c) => {
                    const b = cropBalance(events, c);
                    return (
                      <tr key={c}>
                        <th>
                          <button
                            type="button"
                            onClick={() => {
                              selectCrop(c);
                              pick('');
                            }}
                          >
                            {c}
                          </button>
                        </th>
                        <td data-label="Need">
                          {b.need === null ? 'No request' : kg(b.need)}
                        </td>
                        <td data-label="Open kg">{fmt(b.open)}</td>
                        <td data-label="Booked">{kg(b.firm)}</td>
                        <td data-label="Top-up">{kg(b.extra)}</td>
                        <td data-label="Accepted">{kg(b.accepted)}</td>
                        <td data-label="Balance">
                          {b.delta === null
                            ? '—'
                            : b.delta === 0
                              ? 'Covered'
                              : kg(Math.abs(b.delta)) +
                                (b.delta < 0 ? ' short' : ' excess')}
                        </td>
                      </tr>
                    );
                  })}
              </tbody>
            </table>
          </div>
          {!selected && !lots.length && !plan && (
            <p>Choose a vegetable above to start a listing.</p>
          )}
          {selected && (
            <div aria-live="polite">
              <div className="ng-hero">
                <img
                  alt=""
                  src={
                    [
                      'tomato',
                      'broccoli',
                      'spinach',
                      'carrot',
                      'cucumber',
                    ].includes(selected.toLowerCase())
                      ? '/phase-ii/vegetables/' +
                        selected.toLowerCase() +
                        '.webp'
                      : '/phase-ii/basket.jpg'
                  }
                />
                <div>
                  <small>{selected} · reported plantings</small>
                  <h3>
                    {stats.growers
                      ? stats.growers +
                        (stats.growers === 1 ? ' grower ID' : ' grower IDs')
                      : 'No grower reports'}
                  </h3>
                  <span>
                    Lots without planting details: {stats.missing}. Local
                    records only.
                  </span>
                </div>
              </div>
              {stats.need !== null && stats.need > 0 && (
                <label>
                  Delivery coverage · {kg(stats.accepted)} of {kg(stats.need)}
                  <progress
                    value={Math.min(stats.accepted, stats.need)}
                    max={stats.need}
                  />
                </label>
              )}
              {stats.bookings.map((b) => (
                <div className="ng-meal" key={b.id}>
                  <strong>
                    {b.farm} · fixed {rupees(b.rate)}/kg
                  </strong>
                  <span>{kg(b.quantity)} booked</span>
                  <span>
                    {b.invoice === null
                      ? 'Awaiting receipt'
                      : 'Accepted value ' + rupees(b.invoice)}
                  </span>
                </div>
              ))}
              <a href="#farm-options">
                {farm ? 'List or inspect ' + selected : 'View supplier options'}
              </a>
            </div>
          )}
          <details className="ng-help">
            <summary>How to read the balance</summary>
            <dl>
              <dt>Need and open lots</dt>
              <dd>
                Need is raw kg after yield and stock. Open kg is saleable
                produce still unreserved for the meal date. Processor bookings
                also reduce open kg.
              </dd>
              <dt>Plantings</dt>
              <dd>
                Counts distinct grower codes with planting dates on matching
                lots. Use one anonymous code per farmer. No regional survey or
                planting forecast.
              </dd>
              <dt>Booking and price</dt>
              <dd>
                Compare farm location, collection dates and asking price below.
                Production plus freight is the farmer’s cost per kg. A quote
                reserves nothing. Confirming a booking records the quoted rate
                for its firm and additional kg. It cannot enforce a price or
                transfer money.
              </dd>
              <dt>Balance</dt>
              <dd>
                Accepted hostel deliveries minus need. Dispatched, rejected and
                processor quantities cannot feed this kitchen.
              </dd>
            </dl>
          </details>
        </details>
      </section>
      <Mandi {...props} />
      <History {...props} />
      {closed && (
        <p className="notice">
          Service closed. You can still record payment for accepted deliveries.
        </p>
      )}
      {plan && (
        <section className="panel">
          <h3>Delivery check · {plan.date}</h3>
          <p>
            Net need already accounts for stock. Only accepted hostel deliveries
            can cover the gap.
          </p>
          {plan.needs.map((n) => {
            const s = supply(events, n.crop);
            const delta = rounded(s.booked + s.extra - n.kg);
            const backup = matchLots(events, n.crop).at(0);
            return (
              <div key={n.crop} className="mk-line">
                <b>
                  {n.crop} · need {kg(n.kg)}
                </b>
                <div className="mk-metrics">
                  <span>
                    Booked<b>{kg(s.booked)}</b>
                  </span>
                  <span>
                    Top-up<b>{kg(s.extra)}</b>
                  </span>
                  <span>
                    Accepted<b>{kg(s.accepted)}</b>
                  </span>
                  <span>
                    {s.accepted > n.kg ? 'Excess' : 'Still needed'}
                    <b>{kg(Math.abs(rounded(s.accepted - n.kg)))}</b>
                  </span>
                </div>
                {delta > 0 && (
                  <p className="notice">
                    Overbooked by {kg(delta)}. Keep the commitment. Discuss
                    storage or a revised delivery with the farmer.
                  </p>
                )}
                {(s.pending > 0 || s.inTransit > 0) && (
                  <p>
                    Awaiting shipment {kg(s.pending)} · in transit{' '}
                    {kg(s.inTransit)}
                  </p>
                )}
                {s.fallback > 0 && (
                  <p className="notice">
                    Find {kg(s.fallback)} after open commitments.{' '}
                    {backup
                      ? 'Lowest available ask: ' +
                        backup.data.farm +
                        ' · ' +
                        kg(backup.open) +
                        ' at ' +
                        rupees(backup.data.price) +
                        '/kg. Request a fresh quote.'
                      : 'No eligible open lot. Seek another supplier or review the menu.'}
                  </p>
                )}
              </div>
            );
          })}
        </section>
      )}
      <div id="farm-options" />
      {farm && (
        <details
          key={lots.length + selected + (demo ? (plan?.date ?? '') : '')}
          open={!lots.length || !!selected}
          className="panel"
        >
          <summary>
            {lots.length ? 'List another crop' : 'Your farm lot'}
          </summary>
          <p>
            Enter only saleable produce. Use the same crop name as the meal
            request. All prices are per kg.
          </p>
          <form
            className="mk-form"
            onSubmit={submit(async (f) => {
              if (str(f, 'expiry') < str(f, 'ready')) {
                notify('Last collection must be on or after the ready date.');
                return false;
              }
              notify('');
              const grower = str(f, 'grower'),
                planted = str(f, 'planted');
              if (!!grower !== !!planted || planted > str(f, 'ready')) {
                notify(
                  'Enter both grower code and planting date, on or before availability, or leave both blank.',
                );
                return false;
              }
              return post('lot', {
                ...(grower && (demo || props.device)
                  ? { grower, planted }
                  : {}),
                crop: str(f, 'crop'),
                farm: str(f, 'farm'),
                location: str(f, 'location'),
                ready: str(f, 'ready'),
                expiry: str(f, 'expiry'),
                kg: pos(f, 'qty'),
                cost: pos(f, 'cost'),
                freight: pos(f, 'freight'),
                price: pos(f, 'price'),
              });
            })}
          >
            <label>
              Crop
              <input
                name="crop"
                list="mk-crops"
                required
                pattern=".*\S.*"
                maxLength={60}
                defaultValue={
                  selected || (demo ? (tomato ?? 'Tomato') : undefined)
                }
              />
            </label>
            <datalist id="mk-crops">
              {[
                ...new Set([
                  ...(plan?.needs.map((n) => n.crop) ?? []),
                  'Tomato',
                  'Small onion',
                  'Carrot',
                  'Rice',
                  'Potato',
                  'Banana',
                  'Mango',
                  'Coconut',
                ]),
              ].map((c) => (
                <option value={c} key={c} />
              ))}
            </datalist>
            {(demo || props.device) && (
              <details>
                <summary>Planting record (optional)</summary>
                <label>
                  Anonymous grower code
                  <input name="grower" maxLength={40} />
                </label>
                <label>
                  Planting date
                  <input name="planted" type="date" />
                </label>
                <p>Use the same code for repeat listings by one grower.</p>
              </details>
            )}
            {title('Farm', 'farm', demo ? 'Demo farm' : undefined)}
            {title(
              'Collection point',
              'location',
              demo ? 'Coimbatore' : undefined,
            )}
            {dates(
              'Available from',
              'ready',
              demo ? (plan?.date ?? '2026-12-21') : undefined,
            )}
            {dates(
              'Last collection',
              'expiry',
              demo ? (plan?.date ?? '2026-12-21') : undefined,
            )}
            {field(
              'Eligible kg',
              'qty',
              demo ? 150 : undefined,
              1000000,
              0.001,
            )}
            {field(
              'Production ₹/kg',
              'cost',
              demo ? 6 : undefined,
              1000000,
              0,
              '.01',
            )}
            {field(
              'Farmer freight ₹/kg',
              'freight',
              demo ? 2 : undefined,
              1000000,
              0,
              '.01',
            )}
            {field(
              'Asking ₹/kg',
              'price',
              demo ? 11 : undefined,
              1000000,
              0.01,
              '.01',
            )}
            {error && <p role="alert">{error}</p>}
            <button className="primary">List farm lot</button>
          </form>
        </details>
      )}
      {lots.length > 1 && (
        <label>
          Find supplier
          <input
            type="search"
            placeholder="Crop, farm or location"
            value={filter}
            onChange={(e) => pick(e.target.value)}
          />
        </label>
      )}
      {!farm && !lots.length && (
        <p className="notice">Waiting for a farmer to list eligible produce.</p>
      )}
      {lots
        .filter((l) => !selected || sameCrop(l.data.crop, selected))
        .filter((l) =>
          [l.data.crop, l.data.farm, l.data.location].some((t) =>
            t.toLowerCase().includes(filter.trim().toLowerCase()),
          ),
        )
        .reverse()
        .map((l) => (
          <LotCard key={l.id} {...props} lot={l} />
        ))}
    </div>
  );
}
