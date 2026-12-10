import assert from 'node:assert/strict';
import {
  createLabelDraft, createVerifiedLabelProduct, createLabelComparisonSnapshot, validateLabelDraft,
  formatComparisonGrams, type LabelDraft, type LabelNutrient,
} from '../src/features/scan/labelReview.ts';

const base = createLabelDraft('manual', {
  name: 'Simulated oat snack', ingredients: 'Oats, sugar, salt',
  nutrition: { calories: 110, protein: 3, totalSugars: 4, saturatedFat: 1, transFat: 0, sodium: 20, carbohydrates: 15 },
});
const full: LabelDraft = { ...base, category: 'Muesli & Cereals', basis: '100g', confirmed: true, ingredientCoverage: 'complete' };
type Values = Partial<Record<LabelNutrient, number>>;
type Case = { id: string; draft: LabelDraft; canScore: true; expected: Values }
  | { id: string; draft: LabelDraft; canScore: false; expectedIssue?: string };
const missing = (key: LabelNutrient, raw = '') => ({ ...full, nutrients: { ...full.nutrients, [key]: raw } });

// Fixed development regression fixtures; none is an independent holdout observation.
const cases: Case[] = [
  { id: 'complete-100g', draft: full, canScore: true, expected: { totalSugars: 4, carbohydrates: 15, sodium: 20 } },
  { id: 'serving-25g', draft: { ...full, basis: 'serving', servingGrams: '25' }, canScore: true,
    expected: { totalSugars: 16, carbohydrates: 60, sodium: 80 } },
  { id: 'explicit-zero-is-valid', draft: missing('totalSugars', '0'), canScore: true, expected: { totalSugars: 0 } },
  { id: 'optional-fibre-not-declared', draft: missing('fiber'), canScore: true, expected: { carbohydrates: 15 } },
  { id: 'crop-sugar-row', draft: missing('totalSugars'), canScore: false, expectedIssue: 'Total sugars' },
  { id: 'crop-ingredient-panel', draft: { ...full, ingredients: '' }, canScore: false, expectedIssue: 'complete ingredient list' },
  { id: 'nonempty-crop', draft: { ...full, ingredients: 'Oats, oil,', ingredientCoverage: 'incomplete' }, canScore: false, expectedIssue: 'complete ingredient list' },
  { id: 'ingredients-not-checked', draft: { ...full, ingredientCoverage: '' }, canScore: false, expectedIssue: 'complete ingredient list' },
  { id: 'sugars-exceed-carbs', draft: { ...full, nutrients: { ...full.nutrients, totalSugars: '8', carbohydrates: '5' } }, canScore: false,
    expectedIssue: 'Total sugars are higher than carbohydrates; check that both values come from the same label column' },
  { id: 'added-exceeds-total-sugar', draft: { ...full, basis: 'serving', servingGrams: '25',
    nutrients: { ...full.nutrients, addedSugars: '18', totalSugars: '8' } }, canScore: false,
    expectedIssue: 'Added sugars are higher than total sugars; check that both values come from the same label column' },
  { id: 'minor-rounding-difference', draft: { ...full, nutrients: { ...full.nutrients, totalSugars: '4.2', carbohydrates: '4' } },
    canScore: true, expected: { totalSugars: 4.2 } },
  { id: 'volume-is-not-mass', draft: { ...full, basis: 'unsupported' }, canScore: false, expectedIssue: 'supported label basis' },
  { id: 'serving-weight-missing', draft: { ...full, basis: 'serving', servingGrams: '' }, canScore: false, expectedIssue: 'serving weight in grams' },
  { id: 'qualifier-is-not-zero', draft: missing('totalSugars', '<0.5'), canScore: false, expectedIssue: 'Total sugars' },
  { id: 'impossible-sugar-after-scaling', draft: { ...missing('totalSugars', '30'), basis: 'serving', servingGrams: '25' }, canScore: false, expectedIssue: 'Total sugars' },
  { id: 'category-not-confirmed', draft: { ...full, category: '' }, canScore: false, expectedIssue: 'category' },
  { id: 'not-checked-by-user', draft: { ...full, confirmed: false }, canScore: false },
];

assert.equal(formatComparisonGrams(0), '0');
assert.equal(formatComparisonGrams(0.001), '<0.01');

const results = cases.map(sample => {
  const scoreInput = createVerifiedLabelProduct(sample.draft);
  const snapshot = createLabelComparisonSnapshot(sample.draft);
  const issues = validateLabelDraft(sample.draft).issues;
  // Counterfactual: always permits the record onward. No score formula, Phase I run, or OCR is used.
  const alwaysForward = true;
  const accepted = scoreInput !== null;
  assert.equal(accepted, sample.canScore, sample.id);
  assert.equal(snapshot !== null, accepted, sample.id + ': comparison and scoring gate agree');
  let checkedValues = 0;
  if (sample.canScore) {
    for (const [key, expected] of Object.entries(sample.expected)) {
      const actual = scoreInput?.nutrition[key as LabelNutrient];
      assert.ok(typeof actual === 'number' && Math.abs(actual - expected) < 1e-9, sample.id + ': ' + key);
      checkedValues += 1;
    }
    if (sample.id === 'optional-fibre-not-declared') {
      assert.equal(snapshot?.rows.find(row => row.key === 'fiber')?.per100g, null);
    }
  } else if (sample.expectedIssue) {
    assert.ok(issues.includes(sample.expectedIssue), sample.id + ': expected issue');
  }
  return { id: sample.id, goldEligible: sample.canScore, accepted, alwaysForward, checkedValues };
});

const eligible = results.filter(result => result.goldEligible);
const ineligible = results.filter(result => !result.goldEligible);
const summary = {
  scope: 'synthetic verification-gate development regression, not OCR or user evidence',
  cases: results.length,
  eligible: eligible.length,
  ineligible: ineligible.length,
  checkedNormalizedValues: results.reduce((n, row) => n + row.checkedValues, 0),
  alwaysForward: {
    acceptedEligible: eligible.filter(row => row.alwaysForward).length,
    acceptedIneligible: ineligible.filter(row => row.alwaysForward).length,
  },
  phaseII: {
    acceptedEligible: eligible.filter(row => row.accepted).length,
    acceptedIneligible: ineligible.filter(row => row.accepted).length,
  },
};
console.log(JSON.stringify({ summary, results }, null, 2));
