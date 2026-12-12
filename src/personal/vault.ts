import { storageKey, decodeBook, type RecordBook } from './userState';

export const formerKey = 'nutriguard.personal.v4';
const enc = new TextEncoder();
const aad = enc.encode(storageKey);
const hex = (b: Uint8Array) =>
  Array.from(b, (x) => x.toString(16).padStart(2, '0')).join('');
function bytes(s: string) {
  if (
    typeof s !== 'string' ||
    !s.length ||
    s.length % 2 ||
    s.length > 1000000 ||
    /[^0-9a-f]/.test(s)
  )
    throw Error('Invalid data');
  return Uint8Array.from(s.match(/../g)!, (x) => parseInt(x, 16));
}
export type VaultKey = { key: CryptoKey; salt: string };
export async function derive(
  pass: string,
  salt = hex(crypto.getRandomValues(new Uint8Array(16))),
): Promise<VaultKey> {
  if (pass.trim().length < 12 || pass.length > 256 || salt.length !== 32)
    throw Error('Invalid key parameters');
  const material = await crypto.subtle.importKey(
    'raw',
    enc.encode(pass),
    'PBKDF2',
    false,
    ['deriveKey'],
  );
  const key = await crypto.subtle.deriveKey(
    { name: 'PBKDF2', salt: bytes(salt), iterations: 600000, hash: 'SHA-256' },
    material,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt'],
  );
  return { key, salt };
}
export async function seal(book: RecordBook, { key, salt }: VaultKey) {
  const raw = JSON.stringify(book);
  if (!decodeBook(raw)) throw Error('Invalid record');
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const cipher = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv, additionalData: aad },
    key,
    enc.encode(raw),
  );
  return JSON.stringify({
    v: 5,
    salt,
    iv: hex(iv),
    data: hex(new Uint8Array(cipher)),
  });
}
export async function unlock(pass: string, raw: string) {
  if (raw.length > 1100000) throw Error('Invalid envelope');
  const { v, salt, iv, data } = JSON.parse(raw);
  if (
    v !== 5 ||
    typeof salt !== 'string' ||
    typeof iv !== 'string' ||
    iv.length !== 24
  )
    throw Error('Invalid version');
  const keys = await derive(pass, salt);
  const plain = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv: bytes(iv), additionalData: aad },
    keys.key,
    bytes(data),
  );
  const book = decodeBook(new TextDecoder().decode(plain));
  if (!book) throw Error('Invalid record');
  return { keys, book };
}
