import { describe, expect, it } from 'vitest';
import { answerLabelQuestion, explainLogNutrient } from './labelAnswers';
import { makeFoodLogEntry } from './foodLog';
import type { LabelComparisonSnapshot } from './labelReview';
function example(name: string, grams: number, sugar: number | null, fibre: number | null): LabelComparisonSnapshot {
  return {
    name, source: 'manual', basis: 'serving', originalGrams: grams,
    rows: [
      { key: 'totalSugars', label: 'Total sugars', declared: sugar, per100g: sugar === null ? null : sugar * 100 / grams },
      { key: 'fiber', label: 'Fibre', declared: fibre === null ? null : fibre * grams / 100, per100g: fibre },
    ],
  };
}
const a = example('A',25,7,3), b = example('B',50,10,null);
describe('checked label answer cards', () => {
  it('reverses the printed serving comparison at the same grams and retains the printed evidence', () => {
    const res = answerLabelQuestion('sugars',[a,b],40);
    expect(res.text).toContain('Label 1 has 11.2 g and label 2 has 8 g');
    expect(res.text).toContain('Label 2 has less');
    expect(res.details).toEqual(expect.arrayContaining([expect.stringContaining('7 g total sugars per 25 g')]));
    expect(answerLabelQuestion('serving',[a,b],40).text).toContain('different amounts');
  });
  it('does not compare absent labels, missing values or invalid portions', () => {
    expect(answerLabelQuestion('sugars',[a,null],40).text).toContain('Save two');
    expect(answerLabelQuestion('sugars',[a,b],null).text).toContain('Enter an equal portion');
    expect(answerLabelQuestion('sugars',[a,example('C',50,null,null)],40).text).toContain('Missing isn’t zero');
  });
  it('explains no added sugar without deriving an amount and sets a medical boundary', () => {
    expect(answerLabelQuestion('carbs',[],null)).toMatchObject({text:expect.stringContaining('does not mean zero carbs'),sources:['cdc','fda']});
    expect(answerLabelQuestion('medical',[a,b],40).text).toContain('or advise on medicine or insulin');
  });
  it('explains only historical log values, distinguishes unavailable and preserves zero as known', () => {
    const entries = [makeFoodLogEntry(a,'40')!, makeFoodLogEntry(b,'40')!];
    const answer = explainLogNutrient(entries,'fiber');
    expect(answer.text).toContain('1.2 g recorded (partial). 1 of 2');
    expect(answer.text).toContain('not your whole day');
    expect(answer.text).toContain('doesn’t retain original label columns or photos');
    expect(explainLogNutrient([entries[1]],'fiber').text).toContain('not available');
    const zero = makeFoodLogEntry(example('C',50,0,0),'40')!;
    expect(explainLogNutrient([zero],'fiber').text).toContain('0 g recorded. 1 of 1');
  });
});
