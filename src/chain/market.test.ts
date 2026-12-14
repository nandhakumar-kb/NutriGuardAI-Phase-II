import { it, expect } from 'vitest';
import { type Entry, type Payload } from './contract';
import {
  routes,
  cropBalance,
  supply,
  openLot,
  routeEconomics,
  processingRun,
  shift,
  matchLots,
} from './market';
function event<K extends keyof Payload>(
  kind: K,
  data: Payload[K],
  id: string,
): Entry<K> {
  return { kind, data, id, actor: 'test', at: '2026-12-15' };
}
const plan = event(
  'plan',
  {
    date: '2026-12-15',
    meal: 'Lunch',
    menu: 'Rice',
    forecast: 1040,
    servings: 1092,
    source: 'Test',
    batch: 250,
    needs: [
      {
        crop: 'Tomato',
        kg: 36.4,
        stock: 0,
        price: 10,
        grams: 30,
        yieldPct: 90,
      },
    ],
  },
  'plan',
);
const lot = event(
  'lot',
  {
    farm: 'demo',
    location: 'CBE',
    crop: 'tomato',
    ready: plan.data.date,
    expiry: plan.data.date,
    kg: 150,
    cost: 6,
    freight: 2,
    price: 11,
  },
  'lot',
);
const offer = event(
  'quote',
  { lot: lot.id, buyer: 'hostel', kg: 125, price: 11 },
  'offer',
);
const booked = event('order', { quote: offer.id, kg: 100, extra: 0 }, 'booked');
const shipment = event('dispatch', { order: booked.id, kg: 20 }, 'shipment');
const received = event(
  'receipt',
  { dispatch: shipment.id, accepted: 15, rejected: 5 },
  'received',
);
const basket = [plan, lot, offer, booked];
it('leaves quotes outside reservations and inventory', () => {
  expect(supply(basket.slice(0, 3), 'tomato')).toMatchObject({
    booked: 0,
    accepted: 0,
    fallback: 36.4,
  });
  expect(openLot(basket.slice(0, 3), lot)).toBe(150);
});
it('protects the full 100 kg commitment when 36.4 kg is needed', () => {
  expect(supply(basket, 'Tomato')).toMatchObject({
    booked: 100,
    extra: 0,
    pending: 100,
    accepted: 0,
    shortfall: 36.4,
    fallback: 0,
  });
  expect(openLot(basket, lot)).toBe(50);
});
it('distinguishes optional top-up from the base agreement', () => {
  const orders = [
    plan,
    lot,
    offer,
    event('order', { quote: offer.id, kg: 25, extra: 9 }, 'o'),
  ];
  expect(supply(orders, 'Tomato')).toMatchObject({
    booked: 25,
    extra: 9,
    pending: 34,
    fallback: 2.4,
  });
});
it('subtracts in-flight mass only when estimating a new booking', () => {
  expect(supply([...basket, shipment], 'Tomato')).toMatchObject({
    inTransit: 20,
    accepted: 0,
    shortfall: 36.4,
    fallback: 16.4,
  });
});
it('points out 5 kg rejected and invoices only what was accepted', () => {
  const transactions = [...basket, shipment, received];
  expect(supply(transactions, 'Tomato')).toMatchObject({
    rejected: 5,
    accepted: 15,
    pending: 0,
    inTransit: 0,
    fallback: 21.4,
  });
  expect(routes(transactions)[0].invoice).toBe(165);
  expect(openLot(transactions, lot)).toBe(50);
});
it('never counts diverted produce toward hostel availability', () => {
  const diverted = [
    ...basket,
    event('quote', { lot: lot.id, buyer: 'processor', kg: 50, price: 9 }, 'q2'),
    event('order', { quote: 'q2', kg: 50, extra: 0 }, 'o2'),
    event('dispatch', { order: 'o2', kg: 50 }, 'd2'),
    event('receipt', { dispatch: 'd2', accepted: 50, rejected: 0 }, 'r2'),
  ];
  expect(openLot(diverted, lot)).toBe(0);
  expect(supply(diverted, 'Tomato').accepted).toBe(0);
});
it('respects service date and ranks available lots by ask', () => {
  const outside = event(
    'lot',
    { ...lot.data, expiry: '2026-12-12', ready: '2026-12-11' },
    'old',
  );
  const cheaper = event('lot', { ...lot.data, price: 8 }, 'lower');
  expect(
    matchLots([...basket, outside, cheaper], 'Tomato').map((l) => l.id),
  ).toEqual(['lower', 'lot']);
});
it('marks missing costs and undefined changes explicitly', () => {
  expect(routeEconomics(11, 6, 2, 100)).toEqual({
    net: 9,
    margin: 3,
    totalMargin: 300,
  });
  expect(routeEconomics(11, null, 2, 100).margin).toBeNull();
  expect(shift(0, 10)).toBeNull();
  expect(shift(140, 230)).toBe(64.29);
  expect(shift(50, 30)).toBe(-40);
});
it('uses whole packs, separates crop costs and leaves leftovers unpriced', () => {
  expect(processingRun(50, 9, 21.23, 250, 400, 5, 150, 22)).toEqual({
    packs: 84,
    cropCost: 450,
    remainingGrams: 230,
    cost: 1420,
    perPack: 16.905,
    margin: 428,
  });
  expect(processingRun(50, 9, 0.2, 250, 400, 5, 150, 22)).toBeNull();
  expect(processingRun(50, 9, 21, 250, 400, NaN, 150, 22)).toBeNull();
});
it('separates distinct reported growers, open supply and accepted receipts', () => {
  const first = {
    ...lot,
    data: { ...lot.data, grower: 'G1', planted: '2026-09-01' },
  };
  const second = { ...first, id: 'b', data: { ...first.data, grower: 'g1 ' } };
  const balance = cropBalance(
    [plan, first, second, offer, booked, shipment, received],
    'Tomato',
  );
  expect(balance).toMatchObject({
    growers: 1,
    open: 200,
    accepted: 15,
    firm: 100,
    delta: -21.4,
  });
  expect(balance.bookings[0]).toMatchObject({ invoice: 165, rate: 11 });
  expect(cropBalance(basket, 'tomato')).toMatchObject({
    growers: 0,
    missing: 1,
  });
});
it('does not turn missing demand, quotes or expired lots into eligible deliveries', () => {
  expect(cropBalance(basket, 'onion').need).toBeNull();
  expect(cropBalance([plan, lot, offer], 'tomato').bookings).toEqual([]);
  const old = { ...lot, data: { ...lot.data, expiry: '2025-01-01' } };
  expect(
    cropBalance([plan, old, offer, booked, shipment, received], 'tomato'),
  ).toMatchObject({ accepted: 0, open: 0, delta: -36.4 });
});
