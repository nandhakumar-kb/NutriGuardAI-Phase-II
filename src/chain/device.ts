import type { Entry } from './contract';
const prefix = 'nutriguard.service.v1.';
export function services() {
  return Object.keys(localStorage)
    .filter((k) => k.startsWith(prefix))
    .map((k) => k.slice(prefix.length))
    .sort();
}
export function readService(name: string): Entry[] {
  if (!/^[\p{L}\p{N} ._-]{1,64}$/u.test(name) || !name.trim())
    throw Error('Enter a service name using letters, numbers or spaces.');
  const list = JSON.parse(localStorage.getItem(prefix + name) ?? '[]');
  if (!Array.isArray(list) || list.some((e) => !e?.id || !e.kind || !e.data))
    throw Error('Unreadable service. Use a new name.');
  return list;
}
export async function appendService(
  name: string,
  current: Entry[],
  record: Entry,
) {
  if (!navigator.locks)
    throw Error('Use a browser with secure storage locks to save records.');
  return navigator.locks.request(prefix + name, () => {
    if (JSON.stringify(readService(name)) !== JSON.stringify(current))
      throw Error(
        'This service changed in another tab. Refresh before saving.',
      );
    const next = [...current, record];
    localStorage.setItem(prefix + name, JSON.stringify(next));
    return next;
  });
}
export function download(name: string, value: unknown) {
  const a = document.createElement('a');
  a.download = name + '.json';
  const url = URL.createObjectURL(
    new Blob([JSON.stringify(value, null, 2)], { type: 'application/json' }),
  );
  a.href = url;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
