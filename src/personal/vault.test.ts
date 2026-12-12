import { describe, expect, it } from 'vitest';
import { derive, seal, unlock } from './vault';
import { decodeBook, defaults, empty } from './userState';

const secret = 'offline test sample 429';
const data = empty({
  ...defaults,
  nickname: 'Fictional Ravi',
  consent: true,
  remember: true,
});
describe('record protection', () => {
  it('round trips, hides profile values and uses a new nonce on every change', async () => {
    const keys = await derive(secret);
    expect(keys.key.extractable).toBe(false);
    const first = await seal(data, keys);
    const second = await seal(data, keys);
    expect(first).not.toContain('Ravi');
    expect(JSON.parse(first).iv).not.toEqual(JSON.parse(second).iv);
    expect((await unlock(secret, first)).book).toEqual(data);
  });
  it('rejects modified ciphertext and the wrong passphrase', async () => {
    const raw = await seal(data, await derive(secret));
    const parsed = JSON.parse(raw);
    parsed.data = (parsed.data[0] === 'a' ? 'b' : 'a') + parsed.data.slice(1);
    await expect(unlock(secret, JSON.stringify(parsed))).rejects.toThrow();
    await expect(unlock(secret + '!', raw)).rejects.toThrow();
  });
  it('declines short secrets, malformed envelopes and session-only records', async () => {
    await expect(derive('tiny')).rejects.toThrow();
    await expect(unlock(secret, '{}')).rejects.toThrow();
    expect(decodeBook(JSON.stringify(empty(defaults)))).toBeNull();
    expect(decodeBook('invalid')).toBeNull();
  });
  it('rejects old or invalid entries and applies exclusions on restore', () => {
    const book = empty({ ...data.profile, allergies: ['Milk'] });
    book.plan[0] = { id: 'milk', grams: 130 };
    expect(decodeBook(JSON.stringify(book))?.plan[0]).toBeNull();
    book.plan[1] = { id: 'apple', grams: -1 };
    expect(decodeBook(JSON.stringify(book))).toBeNull();
  });
});
