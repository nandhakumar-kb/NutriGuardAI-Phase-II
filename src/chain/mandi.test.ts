import { it, expect } from 'vitest';
import { parsePrices } from './mandi';
const header = 'Commodity,Market,Arrival_Date,Modal_Price,Variety,Grade\n';
const parse = (text: string) => parsePrices(text, 'fixture', '2026-12-14');
it('handles quoted locations and converts quintals to kg once', () => {
  expect(parse(header + 'Tomato,"A, B",13/12/2026,3030,Local,A')[0]).toEqual({
    crop: 'Tomato',
    location: 'A, B · Local · A',
    price: 30.3,
    date: '2026-12-13',
    source: 'fixture · modal ₹3030/quintal',
  });
});
it('filters future, impossible, blank and nonpositive observations', () => {
  expect(
    parse(
      header +
        [
          '31/02/2026,200',
          '15/12/2026,123',
          '12/12/2026,',
          '14/12/2026,0',
          '13/12/2026,2000',
        ]
          .map((x) => 'Rice,Test,' + x + ',Local,A')
          .join('\n'),
    ),
  ).toHaveLength(1);
});
it('sorts provider results and rejects wrong units', () => {
  const rows = ['2026-10-01', '2026-12-01', '2026-12-02'].map(
    (arrival_date, i) => ({
      arrival_date,
      market: 'Test',
      commodity: 'Tomato',
      modal_price: '1200',
      unit: i === 2 ? 'kg' : 'Quintal',
    }),
  );
  expect(parse(JSON.stringify({ records: rows })).map((x) => x.date)).toEqual([
    '2026-12-01',
    '2026-10-01',
  ]);
  expect(() => parse('{"records":[]}')).toThrow();
});
