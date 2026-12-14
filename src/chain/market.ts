import { rows, latestPlan, type Entry } from './contract';

// Historical wholesale reports from the Phase II handoff. Never used to populate offers.
export const snapshots = [
  {
    date: '2026-11-02',
    url: 'https://www.dtnext.in/news/chennai/raw-mango-gets-cheaper-by-rs-30-check-vegetable-rates-at-koyambedu-market-on-november-2-2026',
    tomato: 50,
    onion: 140,
  },
  {
    date: '2026-11-18',
    url: 'https://www.dtnext.in/news/chennai/garlic-prices-surge-by-rs-90-and-shallots-by-rs-80-while-ginger-drops-by-rs-60-check-vegetable-rates-at-koyambedu-market-on-november-18-2026',
    tomato: 30,
    onion: 220,
  },
  {
    date: '2026-11-20',
    url: 'https://www.dtnext.in/amp/story/news/chennai/beans-prices-increase-by-rs-30-and-shallots-by-rs-10-check-vegetable-rates-at-koyambedu-market-on-november-20-2026',
    tomato: 30,
    onion: 230,
  },
] as const;
export const rounded = (n: number) => Math.round(n * 1000) / 1000;
export const fmt = (value: number | null) =>
  value == null || !Number.isFinite(value)
    ? 'Unknown'
    : value.toLocaleString('en-IN', { maximumFractionDigits: 3 });
export const kg = (value: number | null) =>
  value == null ? 'Unknown' : fmt(value) + ' kg';
export const rupees = (value: number | null) =>
  value == null
    ? 'Unknown'
    : value.toLocaleString('en-IN', {
        style: 'currency',
        currency: 'INR',
        maximumFractionDigits: 2,
      });
export function shift(initial: number, current: number) {
  return initial <= 0 || current < 0
    ? null
    : Math.round(((current - initial) * 10000) / initial) / 100;
}
export function routeEconomics(
  price: number,
  production: number | null,
  freight: number | null,
  amount: number,
) {
  const net = freight === null ? null : rounded(price - freight);
  const margin =
    net === null || production === null ? null : rounded(net - production);
  return {
    net,
    margin,
    totalMargin: margin === null ? null : rounded(margin * amount),
  };
}

/** A processor's scenario. No raw crop is added to a sale or receipt. */
export function processingRun(
  rawKg: number,
  rawPrice: number,
  outputKg: number,
  packGrams: number,
  processing: number,
  packaging: number,
  distribution: number,
  salePrice: number,
) {
  const values = [
    rawKg,
    rawPrice,
    outputKg,
    packGrams,
    processing,
    packaging,
    distribution,
    salePrice,
  ];
  if (
    values.some((v) => !Number.isFinite(v) || v < 0) ||
    !rawKg ||
    !outputKg ||
    !packGrams
  )
    return null;
  const outputGrams = Math.round(outputKg * 1000);
  const packs = Math.floor(outputGrams / packGrams);
  if (!packs) return null;
  const cropCost = rounded(rawKg * rawPrice);
  const cost = rounded(
    cropCost + processing + distribution + packs * packaging,
  );
  return {
    packs,
    cropCost,
    cost,
    remainingGrams: rounded(outputGrams - packs * packGrams),
    perPack: rounded(cost / packs),
    margin: rounded(packs * salePrice - cost),
  };
}

export const sameCrop = (a: string, b: string) =>
  a.trim().toLowerCase() === b.trim().toLowerCase();
export function routes(events: Entry[]) {
  const lots = rows(events, 'lot'),
    orders = rows(events, 'order'),
    dispatches = rows(events, 'dispatch'),
    receipts = rows(events, 'receipt'),
    payments = rows(events, 'payment');
  return rows(events, 'quote').flatMap((quote) => {
    const lot = lots.find((l) => l.id === quote.data.lot);
    if (!lot) return [];
    const order = orders.find((o) => o.data.quote === quote.id);
    const dispatch = dispatches.find((d) => d.data.order === order?.id);
    const receipt = receipts.find((r) => r.data.dispatch === dispatch?.id);
    const payment = payments.find((p) => p.data.order === order?.id);
    const qty = order ? rounded(order.data.kg + order.data.extra) : 0;
    const invoice = receipt
      ? Math.round(quote.data.price * receipt.data.accepted * 100) / 100
      : null;
    return [{ lot, quote, order, dispatch, receipt, payment, qty, invoice }];
  });
}
export const openLot = (events: Entry[], lot: Entry<'lot'>) =>
  rounded(
    lot.data.kg -
      routes(events)
        .filter((r) => r.lot.id === lot.id)
        .reduce((a, r) => a + r.qty, 0),
  );
export function supply(events: Entry[], crop: string) {
  const target =
    latestPlan(events)?.needs.find((n) => sameCrop(n.crop, crop))?.kg ?? 0;
  const purchases = routes(events).filter(
    (r) =>
      r.quote.data.buyer === 'hostel' &&
      sameCrop(r.lot.data.crop, crop) &&
      r.order,
  );
  const sum = (pick: (r: (typeof purchases)[number]) => number) =>
    rounded(purchases.reduce((a, r) => a + pick(r), 0));
  const booked = sum((r) => r.order!.data.kg),
    extra = sum((r) => r.order!.data.extra);
  const pending = sum((r) => (r.dispatch ? 0 : r.qty));
  const inTransit = sum((r) => (r.receipt ? 0 : (r.dispatch?.data.kg ?? 0)));
  const accepted = sum((r) => r.receipt?.data.accepted ?? 0),
    rejected = sum((r) => r.receipt?.data.rejected ?? 0);
  const shortfall = Math.max(0, rounded(target - accepted));
  const fallback = Math.max(0, rounded(shortfall - inTransit - pending));
  return {
    booked,
    extra,
    pending,
    inTransit,
    accepted,
    rejected,
    shortfall,
    unpriced: purchases.filter((r) => r.invoice === null).length,
    fallback,
  };
}
export function matchLots(events: Entry[], crop: string) {
  const date = latestPlan(events)?.date;
  return rows(events, 'lot')
    .filter(
      (l) =>
        sameCrop(crop, l.data.crop) &&
        (!date || (l.data.ready <= date && l.data.expiry >= date)),
    )
    .map((l) => ({ ...l, open: openLot(events, l) }))
    .filter((l) => l.open > 0)
    .sort(
      (a, b) =>
        a.data.price - b.data.price ||
        a.data.expiry.localeCompare(b.data.expiry),
    );
}

// Only growers who provided a planting record. Never infer growers from lot count.
export function cropBalance(events: Entry[], crop: string) {
  const plan = latestPlan(events);
  const need = plan?.needs.find((n) => sameCrop(n.crop, crop));
  const lots = rows(events, 'lot').filter(
    (l) =>
      sameCrop(l.data.crop, crop) &&
      (!plan || (l.data.ready <= plan.date && plan.date <= l.data.expiry)),
  );
  const growers = new Set(
    lots.flatMap((l) =>
      l.data.grower && l.data.planted
        ? [l.data.grower.trim().toLowerCase()]
        : [],
    ),
  );
  const trades = routes(events).filter(
    (r) =>
      r.order &&
      r.quote.data.buyer === 'hostel' &&
      lots.some((l) => l.id === r.lot.id),
  );
  const sum = (f: (r: (typeof trades)[number]) => number) =>
    rounded(trades.reduce((v, r) => v + f(r), 0));
  const accepted = sum((r) => r.receipt?.data.accepted ?? 0);
  const open = rounded(matchLots(events, crop).reduce((v, l) => v + l.open, 0));
  return {
    growers: growers.size,
    missing: lots.filter((l) => !l.data.grower || !l.data.planted).length,
    open,
    need: need?.kg ?? null,
    firm: sum((r) => r.order!.data.kg),
    extra: sum((r) => r.order!.data.extra),
    accepted,
    delta: need ? rounded(accepted - need.kg) : null,
    bookings: trades.map((r) => ({
      farm: r.lot.data.farm,
      id: r.order!.id,
      quantity: r.qty,
      rate: r.quote.data.price,
      invoice: r.invoice,
    })),
  };
}
