import { rows, latestPlan, type Entry, type Review } from './contract';
import { routes, sameCrop, rounded } from './market';
export function service(events: Entry[]) {
  const p = latestPlan(events);
  const accepted = routes(events).filter(
    (r) =>
      r.quote.data.buyer === 'hostel' &&
      r.receipt &&
      r.receipt.data.accepted > 0 &&
      p &&
      r.lot.data.ready <= p.date &&
      r.lot.data.expiry >= p.date,
  );
  const items = (p?.needs ?? []).map((n) => {
    const sources = accepted.filter((r) => sameCrop(n.crop, r.lot.data.crop));
    const kg = rounded(
      sources.reduce((sum, r) => sum + r.receipt!.data.accepted, 0),
    );
    return { ...n, accepted: kg, balance: rounded(kg - n.kg), sources };
  });
  const lots = items.flatMap((i) => i.sources.map((s) => s.receipt!.id));
  const cooked = rows(events, 'batch').reduce((a, b) => a + b.data.servings, 0);
  const review = rows(events, 'review')[0]?.data;
  const remaining = (p?.servings ?? 0) - cooked;
  const ready =
    !!p &&
    items.length > 0 &&
    items.every((i) => i.balance >= 0) &&
    remaining > 0 &&
    !review;
  return {
    items,
    lots,
    cooked,
    p,
    remaining,
    ready,
    review,
    next: ready ? Math.min(remaining, p.batch) : 0,
  };
}
export function validReview(r: Review, cooked: number) {
  return (
    Object.values(r).every(
      (n) => Number.isFinite(n) && n >= 0 && n <= 1000000,
    ) &&
    Number.isInteger(r.served) &&
    Number.isInteger(r.short) &&
    r.served <= cooked &&
    r.compost <= r.pan + r.plate + 1e-9
  );
}
export function followUp(r: Review, buffer: number) {
  const demand = r.served + r.short;
  const waste = rounded(r.pan + r.plate);
  const planned = Math.ceil((demand * (100 + buffer)) / 100);
  return {
    demand,
    waste,
    planned,
    grams: r.served ? rounded((1000 * waste) / r.served) : null,
  };
}
export function advise(events: Entry[]) {
  const { p, items, ready, next, review, cooked } = service(events);
  const list = routes(events);
  const feedback = rows(events, 'feedback');
  const shortage = items.filter((i) => i.balance < 0);
  const open =
    rows(events, 'lot').reduce((a, l) => a + l.data.kg, 0) -
    list.reduce((a, s) => a + s.qty, 0);
  const current = rows(events, 'price').at(-1)?.data;
  const total = list.reduce((a, r) => a + (r.invoice ?? 0), 0);
  return [
    [
      'Demand',
      p
        ? `${p.forecast} expected · ${p.servings} planned`
        : 'Collect attendance before publication.',
    ],
    ['Menu', p?.menu ?? 'Compare four services a day across the week.'],
    ['Nutrition', 'Check the per-plate estimates and trade-offs in Plan.'],
    [
      'Budget',
      list.some((r) => r.receipt)
        ? `₹${rounded(total)} on accepted receipts across buyers, before other costs.`
        : 'No accepted invoices yet.',
    ],
    [
      'Market',
      current
        ? `${current.crop} ₹${current.price}/kg · ${current.location}, ${current.date}`
        : 'Enter a dated local reference before comparing offers.',
    ],
    [
      'Farmer',
      open > 0
        ? `${rounded(open)} kg unbooked across all lots. Check eligibility by date and crop.`
        : 'Check each lot before offering more.',
    ],
    [
      'Procurement',
      shortage.length
        ? shortage
            .map((i) => i.crop + ' ' + -i.balance + ' kg outstanding')
            .join(' · ')
        : p
          ? 'Current receipt quantities cover the plan.'
          : 'Publish the recipe and stock basis first.',
    ],
    [
      'Surplus',
      items.some((i) => i.balance > 0)
        ? 'Review excess receipts for the next service. Keep existing bookings intact.'
        : 'Offer only uncommitted lots to processors.',
    ],
    [
      'Inventory',
      items.length
        ? items
            .map((i) => i.crop + ' ' + i.accepted + ' kg accepted in date')
            .join(' · ')
        : 'Check stock and delivery dates.',
    ],
    [
      'Kitchen',
      ready
        ? `Next batch up to ${next} portions.`
        : `${cooked} portions recorded. Check the service status.`,
    ],
    [
      'Waste',
      review
        ? `${rounded(review.pan + review.plate)} kg edible discard · ${review.short} requests missed · ${feedback.length} feedback entries.`
        : 'Weigh pan and plate discard separately.',
    ],
    [
      'Personal food',
      'Use My food for individual comparisons. Private profiles stay separate.',
    ],
    [
      'Coordinator',
      review
        ? 'Review demand before opening another service.'
        : !p
          ? 'Select a service in Plan.'
          : ready
            ? 'Record a kitchen batch.'
            : cooked
              ? 'Review service counts.'
              : 'Reconcile accepted deliveries.',
    ],
  ];
}
