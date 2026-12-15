import { supplyAnswer } from './supplyAnswers';
import { produceFoods } from '../produce/foodData';
import { foodSource, getComparisonAmounts, getPortionAmount, type ProduceFood } from '../produce/produceScore';
import { answerLabelQuestion, answerSources } from '../scan/labelAnswers';

export type AssistantLink = { name: string; url: string };
export type AssistantAnswer = {
  text: string;
  details?: string[];
  sources?: AssistantLink[];
  action?: AssistantLink;
};
export const assistantSuggestions = [
  'Orange vs pear: which has more fibre in 80 g?',
  'Are total sugars and added sugars the same?',
  'Which of my package labels has less sugar?',
  'What can I cook this week?',
] as const;

const produceAction = { name: 'Open Fresh Produce', url: '/produce' };
const scanAction = { name: 'Compare package labels', url: '/label-compare' };
const shopAction = { name: 'Open Weekly Shop', url: '/tools?tab=shop' };
type Nutrient = 'fibre' | 'vitaminC' | 'carbohydrates' | 'totalSugars';
type ProduceRequest = { foods: ProduceFood[]; nutrient: Nutrient; grams: number; lower: boolean };
export type AssistantResponse = { answer: AssistantAnswer; produceContext: ProduceRequest | null };
const nutrients = {
  fibre: { name: 'fibre', unit: 'g' },
  vitaminC: { name: 'vitamin C', unit: 'mg' },
  carbohydrates: { name: 'carbohydrates', unit: 'g' },
  totalSugars: { name: 'total sugars', unit: 'g' },
} as const;

const produceNames: Readonly<Record<string, RegExp>> = {
  'Apple (with skin)': /\bapples?\b/,
  Banana: /\bbananas?\b/,
  Orange: /\boranges?\b/,
  'Common guava': /\bguavas?\b/,
  Mango: /\bmango(?:es|s)?\b/,
  Pear: /\bpears?\b/,
  Carrot: /\bcarrots?\b/,
  Broccoli: /\bbroccoli\b/,
  Spinach: /\bspinach\b/,
  Tomato: /\btomato(?:es|s)?\b/,
  'Cucumber (with peel)': /\bcucumbers?\b/,
};

const caption = (value: number, unit: string) =>
  value > 0 && value < 0.01 ? `<0.01 ${unit}` : `${new Intl.NumberFormat('en-IN', { maximumFractionDigits: 2 }).format(value)} ${unit}`;

function sourceLabel(question: 'carbs'): AssistantAnswer {
  const answer = answerLabelQuestion(question, [], null);
  return { text: answer.text, sources: answer.sources?.map(source => answerSources[source]) };
}

function answerProduce(request: ProduceRequest): AssistantResponse {
  const { foods, nutrient, grams, lower } = request;
  const { name, unit } = nutrients[nutrient];
  const values = foods.map(food => nutrient === 'vitaminC'
    ? typeof food.vitaminC === 'number' ? getPortionAmount(food.vitaminC, grams) : null
    : getComparisonAmounts(food, nutrient, grams).portion);
  const details = foods.map((food, index) => {
    const value = values[index];
    return `${food.name}: ${value === null ? 'not available' : caption(value, unit)} ${name}.`;
  });
  const sources = foods.flatMap((food, index): AssistantLink[] => {
    if (values[index] === null) return [];
    return [{ name: `USDA: ${food.name}`, url: (nutrient === 'totalSugars' || nutrient === 'carbohydrates')
      ? food.comparisonSource ?? foodSource(food.id) : foodSource(food.id) }];
  });
  const portion = `For ${caption(grams, 'g')} of raw edible produce${foods.length === 2 ? ' each' : ''}`;
  let text: string;
  if (values.some(value => value === null)) {
    text = `${portion}, ${foods.length === 2 ? 'I can’t rank the two foods' : 'I don’t have a value'} for ${name}. An unlisted value isn’t zero.`;
  } else if (foods.length === 1) {
    text = `${portion}, here’s the ${name} amount in the app’s USDA data.`;
  } else {
    const a = values[0] as number;
    const b = values[1] as number;
    text = caption(a, unit) === caption(b, unit)
      ? `${portion}, the ${name} amounts are the same at the displayed precision.`
      : `${portion}, ${foods[(lower ? a < b : a > b) ? 0 : 1].name} has ${lower ? 'less' : 'more'} ${name}. This compares one nutrient, not overall suitability.`;
  }
  return { answer: { text, details, sources, action: produceAction }, produceContext: request };
}

function readPortion(text: string): { grams: number | null; error?: string } {
  const matches = [...text.matchAll(/(?<![\d.,])(-?\d+(?:,\d{3})*(?:\.\d+)?)\s*(?:grams?|g)\b/g)];
  if (/\b\d+(?:\.\d+)?\s*(?:kg|kilograms?|mg|oz|ounces?|ml|cups?|pieces?|slices?|servings?|handfuls?)\b/.test(text)) {
    return { grams: null, error: 'Give me the weight of the edible portion in grams, for example 80 g. I won’t guess from another unit, a cup or a number of pieces.' };
  }
  if (!matches.length) return /\d/.test(text)
    ? { grams: null, error: 'Give me the edible portion weight in grams, for example 80 g.' }
    : { grams: null };
  const [first] = matches;
  const grams = Number(first[1].replaceAll(',', ''));
  if (matches.length > 1 || /\d\s*(?:-|–|—|to)\s*\d+\s*(?:g|grams?)\b/.test(text)) {
    return { grams: null, error: 'Enter one equal weight for both foods, such as 80 g each.' };
  }
  if (!Number.isFinite(grams) || grams < 1 || grams > 1000) {
    return { grams: null, error: 'Enter a portion between 1 g and 1,000 g.' };
  }
  return { grams };
}

export function answerAssistantQuestion(raw: string, previous: ProduceRequest | null = null): AssistantResponse {
  const text = raw.trim().toLowerCase().replace(/[’‘]/g, "'");
  const reply = (answer: AssistantAnswer): AssistantResponse => ({ answer, produceContext: null });

  // Decline personal medical/weight advice before answering a nutrient lookup.
  if (/\b(?:diabet\w*|prediabet\w*|medic\w*|insulin|blood (?:glucose|sugar)|hypoglyc\w*|allerg\w*|pregnan\w*|kidney|hypertens\w*|diagnos\w*|treat(?:ment)?|(?:lose|gain|losing|gaining) weight|weight (?:loss|gain)|safe for me)\b/.test(text)) {
    return reply({
      text: "I can explain label values, but I can’t suggest a personal diet, assess allergy safety, predict blood glucose or advise on weight or treatment. Ask a qualified clinician or dietitian for guidance specific to you.",
      sources: /\b(?:diabet\w*|insulin|blood (?:glucose|sugar))\b/.test(text) ? [answerSources.cdc] : undefined,
      action: scanAction,
    });
  }

  const supply = supplyAnswer(text);
  if (supply) return reply(supply);
  if (/\b(?:added sugars?|(?:total sugars?|sugars?) and (?:total |added )?sugars?|(?:carbs?|carbohydrates?) and (?:total )?sugars?|carb vs sugar)\b/.test(text) &&
    (/\b(?:added sugars?|difference|same|what|versus|vs)\b/.test(text))) {
    return reply(sourceLabel('carbs'));
  }
  if (/\b(?:sugar[ -]?free|vegan|plant[ -]?based)\b/.test(text)) {
    return reply({
      text: 'I can’t confirm a front-of-pack claim or certify that a product is vegan. Check the full ingredients and the nutrition panel on the actual package. No added sugar and zero total sugars are different, and missing values don’t prove either claim.',
      sources: [answerSources.fssai, answerSources.fda], action: scanAction,
    });
  }
  if (/\b(?:cook|recipe|meal(?:s| plan)?|grocery|groceries|pantry|shop(?:ping)?|budget|price|order|cheaper|affordable|breakfast|lunch|dinner|snack)\b/.test(text)) {
    return reply({
      text: 'Use Weekly Shop for breakfast, lunch, snack and dinner ideas. It groups the ingredients into one grocery list and compares totals from the prices you enter. I don’t fetch live prices, place orders, or recommend a medical diet.',
      action: shopAction,
    });
  }

  const foods = produceFoods.filter(food => produceNames[food.name]?.test(text));
  const detected = [
    /\b(?:fiber|fibre)\b/.test(text) && 'fibre',
    /\bvitamin\s*c\b/.test(text) && 'vitaminC',
    /\b(?:carbs?|carbohydrates?)\b/.test(text) && 'carbohydrates',
    /\bsugars?\b/.test(text) && 'totalSugars',
  ].filter((key): key is Nutrient => Boolean(key));
  const nutrient = detected[0];
  const isPortionFollowup = Boolean(previous) &&
    /^(?:(?:and|what about|how about|for|make it)\s+)?-?\d+(?:,\d{3})*(?:\.\d+)?\s*(?:g|grams?|kg|cups?|ml)(?:\s+each)?[?.!]*$/i.test(text);

  if ((foods.length && nutrient) || isPortionFollowup) {
    if (/\b(?:cooked|boiled|roasted|steamed|fried|baked|dried|juiced?|canned|frozen|peeled|without (?:skin|peel))\b/.test(text)) {
      return reply({ text: 'These records are for raw produce in the stated form. I can’t reuse the raw values for a different preparation.', action: produceAction });
    }
    if (detected.length > 1) return reply({ text: 'Ask about one nutrient at a time: fibre, vitamin C, carbohydrates, or total sugars.', action: produceAction });
    if (foods.length > 2) return reply({ text: 'I can compare up to two foods at one equal weight. Try “orange vs pear for fibre”.', action: produceAction });
    if (foods.length === 1 && /\b(?:vs|versus|compare|between|which)\b/.test(text)) {
      return reply({ text: `I found only ${foods[0].name} in that comparison. Name another supported food, such as orange or pear.`, action: produceAction });
    }
    const portion = readPortion(text);
    if (portion.error) return reply({ text: portion.error, action: produceAction });
    if (isPortionFollowup && previous && portion.grams !== null) {
      return answerProduce({ ...previous, grams: portion.grams });
    }
    if (foods.length && nutrient) return answerProduce({ foods, nutrient, grams: portion.grams ?? 100, lower: /\b(?:less|lower|least|lowest|fewer)\b/.test(text) });
  }
  if (/\b(?:serving|portions?|per 100\s*g|equal (?:weight|amount)|same weight|nutrition (?:facts|panel)|packages?|labels?|fibre|fiber|sugars?|carbs?)\b/.test(text)) {
    return reply({
      text: 'Compare the same weight of both foods. For a value listed per serving, divide the nutrient amount by the serving weight in grams and multiply by the weight you want to compare. For your own foods, check and save both labels in Scan. Missing values stay unknown.',
      sources: [answerSources.fssai], action: scanAction,
    });
  }
  return reply({ text: 'I don’t have a checked answer to that question. Try asking about a food label, comparing the fibre in orange and pear, or planning your weekly shop. I won’t guess about products or prices.' });
}
