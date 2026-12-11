import { describe, expect, it } from 'vitest';
import { evaluateDemoLabel } from './demoLabels';

describe('guided no-key demo uses the production label gate', () => {
  it('does not score an unchecked example', () => {
    expect(evaluateDemoLabel('a', false).product).toBeNull();
    expect(evaluateDemoLabel('a', false).comparison).toBeNull();
  });
  it('withholds cropped inputs even if checked', () => {
    const result = evaluateDemoLabel('cropped', true);
    expect(result.issues).toContain('complete ingredient list');
    expect(result.product).toBeNull();
    expect(result.comparison).toBeNull();
  });
  it('compares the two original columns at an equal 30 g and keeps missing fibre unknown', () => {
    const a = evaluateDemoLabel('a', true).comparison!;
    const b = evaluateDemoLabel('b', true).comparison!;
    expect([a.originalGrams, b.originalGrams]).toEqual([30, 50]);
    expect([a.rows[1].declared, b.rows[1].declared]).toEqual([3, 4]);
    expect([a.rows[1].per100g! * .3, b.rows[1].per100g! * .3]).toEqual([3, 2.4]);
    expect(b.rows[2].per100g).toBeNull();
  });
});
