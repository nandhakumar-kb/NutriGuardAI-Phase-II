// Preserve bookmarks, including campus view, archived tool steps and handoff state.
const redirects = new Map([
  ['personal', '/tools'],
  ['food-log', '/tools?tab=log'],
  ['weekly-shop', '/tools?tab=shop'],
  ['assistant', '/?chef=1'],
  ['demo', '/label-compare?practice=1'],
  ['hostel', '/workspace'],
  ['farm', '/workspace?stage=market'],
  ['chain', '/workspace'],
  ['campus', '/workspace?tool=kpr'],
  ['about', '/#about'],
  ['faqs', '/help#questions'],
  ['how-it-works', '/help#method'],
]);

export function legacyTarget(path: string, search: string, hash: string) {
  const parts = path.replace(/^\/|\/+$/g, '').split('/');
  const key = parts[0].toLowerCase();
  let dest = redirects.get(key);
  if (parts.length === 2 && (key === 'hostel' || key === 'farm')) {
    dest =
      '/workspace?tool=' +
      (key === 'hostel' ? 'lunch' : 'harvest') +
      '&step=' +
      encodeURIComponent(parts[1]);
  } else if (parts.length !== 1) return null;
  if (!dest) return null;
  const url = new URL(dest, 'https://example.invalid');
  new URLSearchParams(search).forEach((value, k) => {
    if (!url.searchParams.has(k)) url.searchParams.set(k, value);
  });
  return url.pathname + url.search + (url.hash || hash);
}
