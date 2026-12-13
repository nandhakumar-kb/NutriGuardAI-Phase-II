import { it, expect } from 'vitest';
import { service, followUp, validReview, advise } from './service';
import type { Entry } from './contract';
const ev = [
  [
    'plan',
    {
      servings: 1092,
      batch: 300,
      date: '2026-12-15',
      needs: [{ kg: 36.4, crop: 'Tomato' }],
    },
  ],
  [
    'lot',
    { crop: 'Tomato', kg: 150, ready: '2026-12-14', expiry: '2026-12-16' },
  ],
  ['quote', { lot: '1', kg: 100, buyer: 'hostel', price: 11 }],
  ['order', { quote: '2', kg: 100, extra: 0 }],
  ['dispatch', { order: '3', kg: 100 }],
  ['receipt', { dispatch: '4', accepted: 100, rejected: 0 }],
].map(([kind, data], i) => ({
  kind,
  data,
  id: String(i),
  actor: 'test',
  at: '',
})) as Entry[];
it('requires receipts rather than quotes or dispatches', () => {
  for (let n = 1; n <= 5; n++)
    expect(service(ev.slice(0, n)).ready).toBe(false);
  expect(service(ev).items[0].balance).toBe(63.6);
  expect(service(ev).lots).toEqual(['5']);
});
it('excludes processor and out-of-date deliveries', () => {
  for (const [i, field] of [
    [2, { buyer: 'processor' }],
    [1, { expiry: '2026-12-14' }],
    [1, { ready: '2026-12-16' }],
  ] as const) {
    const copy = structuredClone(ev);
    Object.assign(copy[i].data, field);
    expect(service(copy).ready).toBe(false);
  }
});
it('respects remaining batch size', () => {
  const all = [
    ...ev,
    ...[1, 2, 3].map((i) => ({
      id: 'b' + i,
      kind: 'batch' as const,
      data: { servings: 300, lots: ['5'] },
      actor: 'x',
      at: '',
    })),
  ];
  expect(service(all).next).toBe(192);
  expect(advise(all)).toHaveLength(13);
});
const r = {
  served: 1040,
  short: 0,
  pan: 7,
  plate: 6,
  redistributed: 0,
  compost: 2,
};
it('keeps shortages in demand and avoids double counting compost', () => {
  expect(followUp(r, 5)).toEqual({
    planned: 1092,
    demand: 1040,
    grams: 12.5,
    waste: 13,
  });
  expect(followUp({ ...r, served: 0, short: 9 }, 0)).toEqual({
    planned: 9,
    demand: 9,
    grams: null,
    waste: 13,
  });
});
it('rejects impossible reviews', () => {
  expect(validReview(r, 1092)).toBe(true);
  expect(validReview(r, 1000)).toBe(false);
  expect(validReview({ ...r, compost: 14 }, 1092)).toBe(false);
  expect(validReview({ ...r, served: 1.5 }, 1092)).toBe(false);
});
