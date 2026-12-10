import { formatComparisonGrams, labelComparisonFields, type LabelComparisonSnapshot } from './labelReview';
import { summarizeFoodLog, type FoodLogEntry } from './foodLog';

export const answerSources = {
  fssai: { name: 'FSSAI: label amounts and serving units', url: 'https://www.fssai.gov.in/docs/food-law/regulations/Comp_Labelling_Display_Version_IX_04_12_2026.pdf#page=10' },
  fda: { name: 'FDA: how to read a nutrition label', url: 'https://www.fda.gov/food/nutrition-facts-label/how-understand-and-use-nutrition-facts-label' },
  cdc: { name: 'CDC: carbs and label reading', url: 'https://www.cdc.gov/diabetes/healthy-eating/carb-counting-manage-blood-sugar.html' },
};

export const labelQuestions = {
  sugars: 'Which has less sugar at the same weight?',
  serving: 'Why do the amounts on my packages differ?',
  carbs: 'Are carbs, total sugars and added sugars the same?',
  medical: 'Can this tell me what to eat for diabetes?',
} as const;
export type LabelQuestion = keyof typeof labelQuestions;
export type LabelAnswer = { text: string; details?: string[]; sources?: (keyof typeof answerSources)[] };
const fmt = (g: number) => `${formatComparisonGrams(g)} g`;

export function answerLabelQuestion(question: LabelQuestion, slots: readonly (LabelComparisonSnapshot | null)[], grams: number | null): LabelAnswer {
  if (question === 'medical') return {
    text: 'I can show checked carb and sugar amounts for a portion. I can’t tell you which food is right for your diabetes, predict your blood glucose, or advise on medicine or insulin. Ask your clinician or dietitian about personal food choices.',
    sources: ['cdc'],
  };
  if (question === 'carbs') return {
    text: 'No. Sugars are a type of carbohydrate, and starches are another. Added sugars are part of total sugars, not extra on top. “No added sugar” does not mean zero carbs. If a value isn’t listed, I don’t infer it from a claim on the front.',
    sources: ['cdc','fda'],
  };
  const [a,b] = slots;
  if (!a || !b) return { text: 'Save two checked package labels before comparing them.' };
  const labels = [a,b];
  const rows = labels.map(slot => slot.rows.find(row => row.key === 'totalSugars'));
  const details = labels.map((slot, i) => {
    const reported = rows[i]?.declared;
    return `Label ${i + 1}, ${slot.name}: ${reported == null ? 'total sugars not available' : `${fmt(reported)} total sugars per ${fmt(slot.originalGrams)} on the checked label`}.`;
  });
  if (question === 'serving') return {
    text: a.originalGrams === b.originalGrams
      ? 'The two checked columns use the same weight. Differences are not due to different column weights.'
      : 'The two checked columns refer to different amounts of food. A smaller number on the package does not necessarily mean less sugar at the same weight. Compare both at the same number of grams.',
    details, sources: ['fssai'],
  };
  if (grams === null) return { text: 'Enter an equal portion from 1 to 1,000 g to compare sugars at that weight.', details };
  const left = rows[0]?.per100g, right = rows[1]?.per100g;
  if (left == null || right == null) return { text: 'I can’t compare total sugars because at least one checked value is unavailable. Missing isn’t zero.', details };
  const x = fmt(left * grams / 100), y = fmt(right * grams / 100);
  const result = x === y ? 'The amounts display the same at this precision.' : `Label ${left < right ? '1' : '2'} has less total sugar at this weight.`;
  return { text: `For ${fmt(grams)} of each food: Label 1 has ${x} and label 2 has ${y} total sugars. ${result} This compares one nutrient, not overall suitability.`, details };
}

export function explainLogNutrient(entries: readonly FoodLogEntry[], key: typeof labelComparisonFields[number]['key']): LabelAnswer {
  const row = summarizeFoodLog(entries).find(item => item.key === key);
  if (!row || !row.entryCount) return { text: 'There are no portions logged on this page.' };
  const coverage = `${row.knownCount} of ${row.entryCount} logged portions with a value.`;
  return {
    text: (row.total === null ? `${row.label}: not available. ` : `${row.label}: ${fmt(row.total)} recorded${row.partial ? ' (partial)' : ''}. `) +
      `${coverage} This covers only portions logged on this page, not your whole day. This log doesn’t retain original label columns or photos.`,
  };
}
