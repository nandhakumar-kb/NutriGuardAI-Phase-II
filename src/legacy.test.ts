import { expect, test } from 'vitest';
import { legacyTarget } from './legacy';

test.each([
  ['/tools', '/produce'],
  ['/chain', '/workspace'],
  ['/hostel', '/workspace'],
  ['/farm', '/workspace?stage=market'],
  ['/hostel/week', '/workspace'],
  ['/farm/route', '/workspace?stage=market'],
  ['/personal', '/produce'],
  ['/weekly-shop', '/workspace'],
  ['/food-log', '/label-compare'],
  ['/demo', '/label-compare?practice=1'],
  ['/assistant', '/?chef=1'],
  ['/about', '/#about'],
  ['/faqs', '/help#questions'],
  ['/how-it-works', '/help#method'],
  ['/campus', '/workspace?tool=kpr'],
])('retire %s without a redirect loop', (path, to) => {
  expect(legacyTarget(path, '', '')).toBe(to);
  expect(legacyTarget(to.split(/[?#]/)[0], '', '')).toBeNull();
});
test('keep score bookmarks and reject unrelated paths', () => {
  expect(legacyTarget('/campus/', '?view=scores', '#info')).toBe(
    '/workspace?tool=kpr&view=scores#info',
  );
  expect(legacyTarget('/farm/x/y', '', '')).toBeNull();
});
