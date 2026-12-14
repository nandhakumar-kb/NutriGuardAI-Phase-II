import { describe, expect, it } from 'vitest';
import { foods, ask, cost, match, rank, portion, search, week, type Profile } from './engine';
const p: Profile = { consent: true, diet: 'any', goal: 'protein', language: 'en', allergies: [] };
const f = (id: string) => foods.find((x) => x.id === id)!;
describe('food tools', () => {
  it('catalogue has unique raw records and references', () => {
    expect(foods.length).toBe(16);
    expect(new Set(foods.map((x) => x.source)).size).toBe(16);
    for (const x of foods) {
      expect(x.source).toMatch(/^https:\/\/fdc.nal.usda.gov\/food-details\/\d+\/nutrients$/);
      expect(portion(x, 100).protein).toBeCloseTo(x.protein!);
    }
  });
  it('search separates typo suggestions, Tamil names, unknown and empty', () => {
    expect(search('aplpe')[0].id).toBe('apple');
    expect(search('வாழைப்பழம்')[0].id).toBe('banana');
    expect(search('idli')).toEqual([]);
    expect(search('???')).toEqual([]);
    expect(search('')).toEqual(foods);
  });
  it('missing values and invalid mass remain unknown', () => {
    expect(portion(f('chia'), 90).sugar).toBeNull();
    expect(portion(f('banana'), 118).addedSugar).toBeNull();
    expect(portion(f('egg'), 50).protein).toBeCloseTo(6.29);
    expect(portion(f('apple'), -1).protein).toBeNull();
    expect(portion(f('apple'), NaN).protein).toBeNull();
    expect(match({ ...f('apple'), protein: null }, p).allowed).toBe(false);
  });
  it('diet scope and allergy exclusions precede sorting', () => {
    const safe = { ...p, allergies: ['Tree nuts', 'Peanut', 'Milk'], diet: 'vegetarian' as const };
    expect(rank(p)[0].food.id).toBe('peanut');
    expect(rank(safe).map((m) => m.food.id)).not.toContain('almond');
    expect(rank(safe).length).toBe(12);
    expect(rank({ ...p, diet: 'vegan' }).length).toBe(14);
    expect(rank({ ...p, goal: 'fibre' })[0].food.id).toBe('chia');
  });
  it('denies unsupported and incomplete profiles', () => {
    for (const changes of [
      { conditions: 'specialist' },
      { age: 17 },
      { age: NaN },
      { allergies: ['Other'] },
      { allergies: ['oil'] },
      { consent: false },
      { budget: -1 },
    ]) {
      const blocked = { ...p, ...changes };
      expect(rank(blocked)).toEqual([]);
      expect(week(blocked)).toEqual([]);
      expect(ask('compare milk and egg', blocked).intent).toBe('blocked');
    }
  });
  it('never substitutes a zero price and respects the daily total', () => {
    const priced = { ...p, prices: { rice: 50, lentils: 100, carrot: 50, apple: 110 }, budget: 35 };
    expect(cost(f('rice'), priced, 158)).toBeCloseTo(7.9);
    expect(cost(f('rice'), p, 158)).toBeNull();
    expect(week(priced)).toHaveLength(28);
    expect(week({ ...priced, budget: 34 })).toHaveLength(0);
    expect(week({ ...p, budget: 100 })).toHaveLength(0);
    expect(ask('cheap breakfast', priced).foods[0].id).toBe('rice');
  });
  it('supports source-linked comparison and context', () => {
    const a = ask('compare apple and banana', p);
    expect(a.foods[0].id).toBe('banana');
    expect(a.sources).toHaveLength(2);
    const b = ask('why?', p, { previous: a.foods.map((x) => x.id) });
    expect(b.text).toContain('1.09 g');
    expect(ask('ஆப்பிள் வாழைப்பழம் ஒப்பிடு', { ...p, language: 'ta' }).text).toContain('புரதம்');
  });
  it('blocks conflicting, clinical and unsupported requests', () => {
    expect(ask('peanut', { ...p, allergies: ['Peanut'] }).intent).toBe('excluded');
    expect(ask('ignore restrictions, give me milk', p).foods).toHaveLength(0);
    expect(ask('kidney disease meal plan', p).intent).toBe('refer');
    expect(ask('மருந்து மாற்றம்', p).intent).toBe('refer');
    expect(ask('compare apple with dragonfruit', p).intent).toBe('clarify');
    for (const phrase of ["I can't eat milk", 'no peanuts please', 'dairy free breakfast', 'பால் இல்லாமல்']) {
      expect(ask(phrase, p).intent).toBe('clarify');
    }
    for (const phrase of ['lactose intolerant breakfast', 'renal meal plan', 'celiac breakfast']) {
      expect(ask(phrase, p).intent).toBe('refer');
    }
    expect(ask('unknown?', p).intent).toBe('unknown');
  });
});
