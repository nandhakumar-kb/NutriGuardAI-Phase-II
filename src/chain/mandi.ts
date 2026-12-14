import Papa from 'papaparse';
import type { Price } from './contract';

export const indiaDay = () =>
  new Date().toLocaleDateString('sv-SE', { timeZone: 'Asia/Kolkata' });
export const resource = '9ef84268-d588-465a-a308-a864a43d0070';
export function parsePrices(
  raw: string,
  source: string,
  today = indiaDay(),
): Price[] {
  if (raw.length > 4_000_000)
    throw Error('Choose a smaller file (up to 4 MB).');
  let items: unknown;
  if (raw.trimStart().startsWith('[') || raw.trimStart().startsWith('{')) {
    const json = JSON.parse(raw);
    items = Array.isArray(json) ? json : json?.records;
  } else {
    const csv = Papa.parse(raw, {
      header: true,
      delimiter: ',',
      skipEmptyLines: 'greedy',
    });
    if (csv.errors.length) throw Error('Check the CSV header and row lengths.');
    items = csv.data;
  }
  if (!Array.isArray(items))
    throw Error('Expected an AGMARKNET file with dated mandi prices.');
  const result: Price[] = [];
  for (const item of items) {
    if (!item || typeof item !== 'object') continue;
    const r = Object.fromEntries(
      Object.entries(item).map(([k, v]) => [
        k.toLowerCase().replace(/[^a-z]/g, ''),
        String(v ?? '').trim(),
      ]),
    );
    const date = (r.arrivaldate ?? '').replace(
      /^(\d\d)[/-](\d\d)[/-](\d{4})$/,
      '$3-$2-$1',
    );
    const valid = new Date(date + 'T00:00:00Z');
    const price = Number(r.modalprice);
    if (
      !/^\d{4}-\d\d-\d\d$/.test(date) ||
      date > today ||
      !Number.isFinite(valid.valueOf()) ||
      valid.toISOString().slice(0, 10) !== date ||
      !/^\d+(\.\d+)?$/.test(r.modalprice) ||
      !(price > 0 && price <= 1e8) ||
      !r.commodity ||
      !r.market ||
      (r.unit && !/^(q|quintal|qtl)$/i.test(r.unit))
    )
      continue;
    const location = [r.market, r.district, r.state, r.variety, r.grade]
      .filter(Boolean)
      .join(' · ');
    if (location.length > 300 || r.commodity.length > 100) continue;
    result.push({
      crop: r.commodity,
      location,
      date,
      price: price / 100,
      source: source + ' · modal ₹' + price + '/quintal',
    });
  }
  if (!result.length)
    throw Error(
      'No valid dated prices. Check commodity, market, arrival date and modal price per quintal.',
    );
  return result.sort((a, b) => b.date.localeCompare(a.date));
}
