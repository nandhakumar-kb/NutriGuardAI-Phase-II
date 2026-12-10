const fields = [
  { key: 'calories', label: 'Energy', unit: 'kcal', required: true, aliases: ['energy'] },
  { key: 'protein', label: 'Protein', unit: 'g', required: true, aliases: [] },
  { key: 'totalSugars', label: 'Total sugars', unit: 'g', required: true, aliases: ['totalSugar', 'sugar', 'sugars'] },
  { key: 'saturatedFat', label: 'Saturated fat', unit: 'g', required: true, aliases: [] },
  { key: 'transFat', label: 'Trans fat', unit: 'g', required: true, aliases: [] },
  { key: 'sodium', label: 'Sodium', unit: 'mg', required: true, aliases: [] },
  { key: 'totalFat', label: 'Total fat', unit: 'g', required: false, aliases: ['fat'] },
  { key: 'addedSugars', label: 'Added sugars', unit: 'g', required: false, aliases: ['addedSugar'] },
  { key: 'carbohydrates', label: 'Carbohydrates', unit: 'g', required: false, aliases: ['carbs'] },
  { key: 'fiber', label: 'Fibre', unit: 'g', required: false, aliases: ['fibre'] },
  { key: 'calcium', label: 'Calcium', unit: 'mg', required: false, aliases: [] },
  { key: 'cholesterol', label: 'Cholesterol', unit: 'mg', required: false, aliases: [] },
  { key: 'caffeine', label: 'Caffeine', unit: 'mg', required: false, aliases: [] },
] as const;

export const labelFields = fields;
export type LabelNutrient = (typeof fields)[number]['key'];
export type LabelBasis = '' | '100g' | 'serving' | 'unsupported';
export type DraftOrigin = 'photo' | 'manual';
export type IngredientCoverage = '' | 'complete' | 'incomplete';
export interface LabelDraft {
  name: string;
  category: string;
  ingredients: string;
  ingredientCoverage: IngredientCoverage;
  allergens: string;
  additives: string;
  basis: LabelBasis;
  servingGrams: string;
  nutrients: Record<LabelNutrient, string>;
  source: DraftOrigin;
  confirmed: boolean;
}

function asRecord(value: unknown): Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
    ? value as Record<string, unknown> : {};
}

function asText(value: unknown, separator = '\n'): string {
  if (typeof value === 'string') return value.trim();
  if (Array.isArray(value)) return value.filter((v): v is string => typeof v === 'string').join(separator).trim();
  return '';
}

// Blank and malformed values never become 0. Ranges, 'trace', '<' and other
// qualified measurements are not exact inputs to the existing score formula.
function parseDecimal(raw: string): number | undefined {
  const value = raw.trim();
  if (!/^\d+(?:\.\d+)?$/.test(value)) return undefined;
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : undefined;
}

export function createLabelDraft(source: DraftOrigin, payload?: unknown): LabelDraft {
  const record = asRecord(payload);
  const nutrition = asRecord(record.nutrition);
  const nutrients = Object.fromEntries(fields.map(({ key, aliases }) => {
    const raw = [key, ...aliases].map(alias => nutrition[alias]).find(v => v !== undefined && v !== null);
    const text = typeof raw === 'number' || typeof raw === 'string' ? String(raw) : '';
    return [key, parseDecimal(text) !== undefined ? text : ''];
  })) as LabelDraft['nutrients'];
  const name = asText(record.name);
  return {
    name: /^(unknown|n\/?a)$/i.test(name) ? '' : name,
    // The extractor guesses a category and doesn't report column basis. Both
    // are intentionally empty until the user selects them.
    category: '',
    ingredients: asText(record.ingredients),
    ingredientCoverage: '',
    allergens: asText(record.allergens, ', '),
    additives: asText(record.additives, ', '),
    basis: '',
    servingGrams: '',
    nutrients,
    source,
    confirmed: false,
  };
}

function splitIngredients(text: string): string[] {
  // Preserve commas inside nested label entries (e.g. flavouring (A, B)).
  const list: string[] = [];
  let depth = 0;
  let start = 0;
  for (let i = 0; i < text.length; i += 1) {
    const char = text[i];
    if (char === '(' || char === '[') depth += 1;
    else if (char === ')' || char === ']') depth = Math.max(0, depth - 1);
    else if (depth === 0 && (char === '\n' || char === ',')) {
      const item = text.slice(start, i).trim();
      if (item) list.push(item);
      start = i + 1;
    }
  }
  const last = text.slice(start).trim();
  if (last) list.push(last);
  return list;
}

export function validateLabelDraft(draft: LabelDraft) {
  const issues = new Set<string>();
  const invalidNutrients = new Set<LabelNutrient>();
  const nutrientConflicts = new Map<LabelNutrient, string>();
  const servingMass = parseDecimal(draft.servingGrams);
  const factor = draft.basis === '100g' ? 1
    : draft.basis === 'serving' && servingMass && servingMass > 0 ? 100 / servingMass : undefined;

  if (!draft.name.trim()) issues.add('product name');
  if (!draft.category.trim()) issues.add('category');
  if (draft.ingredientCoverage !== 'complete' || !splitIngredients(draft.ingredients).length || /^(unknown|not (visible|listed|available)|n\/?a|none|-+)$/i.test(draft.ingredients.trim())) issues.add('complete ingredient list');
  if (factor === undefined || !Number.isFinite(factor)) {
    issues.add(draft.basis === 'serving' ? 'serving weight in grams' : 'supported label basis');
  } else if (draft.servingGrams.trim() && (!servingMass || servingMass <= 0)) {
    issues.add('serving weight in grams');
  }

  const nutrition: Partial<Record<LabelNutrient, number>> = {};
  for (const { key, label, required, unit } of fields) {
    const raw = draft.nutrients[key];
    const declared = parseDecimal(raw);
    if (declared === undefined) {
      if (required || raw.trim()) {
        issues.add(label);
        invalidNutrients.add(key);
      }
      continue;
    }
    if (factor !== undefined) {
      const normalized = declared * factor;
      if (!Number.isFinite(normalized) || (unit === 'g' && normalized > 100.01)) {
        issues.add(label);
        invalidNutrients.add(key);
      } else {
        nutrition[key] = normalized;
      }
    }
  }
  // Compare amounts as declared on the same column, before portion scaling.
  // Allow up to 0.5 g for small rounding differences; this is an app review
  // threshold, not a limit for regulatory compliance. Omitted values stay unknown.
  for (const [part, whole, partName, wholeName] of [
    ['totalSugars', 'carbohydrates', 'Total sugars', 'carbohydrates'],
    ['addedSugars', 'totalSugars', 'Added sugars', 'total sugars'],
  ] as const) {
    const a = parseDecimal(draft.nutrients[part]);
    const b = parseDecimal(draft.nutrients[whole]);
    if (a !== undefined && b !== undefined && a > b + 0.5) {
      const message = `${partName} are higher than ${wholeName}; check that both values come from the same label column`;
      issues.add(message);
      nutrientConflicts.set(part, message);
    }
  }
  return { issues: [...issues], invalidNutrients, nutrientConflicts, servingMass, nutrition };
}

export function createVerifiedLabelProduct(draft: LabelDraft) {
  const result = validateLabelDraft(draft);
  if (result.issues.length || !draft.confirmed) return null;
  const declaredList = (text: string) => /^(none( (declared|listed))?|not (visible|listed|available)|unknown|n\/?a|-+)$/i.test(text.trim()) ? [] : splitIngredients(text);

  return {
    id: 'custom' as const,
    name: draft.name.trim(),
    category: draft.category.trim(),
    ingredients: splitIngredients(draft.ingredients),
    allergens: declaredList(draft.allergens),
    additives: declaredList(draft.additives),
    nutrition: result.nutrition,
    ...(result.servingMass ? { serving_size: `${result.servingMass} g` } : {}),
    labelReview: { source: draft.source, basis: draft.basis },
  };
}

export const labelComparisonFields = [
  { key: 'carbohydrates', label: 'Carbohydrates' },
  { key: 'totalSugars', label: 'Total sugars' },
  { key: 'fiber', label: 'Fibre' },
] as const;

export function createLabelComparisonSnapshot(draft: LabelDraft) {
  const product = createVerifiedLabelProduct(draft);
  if (!product || (draft.basis !== '100g' && draft.basis !== 'serving')) return null;
  return {
    name: product.name,
    source: draft.source,
    basis: draft.basis,
    originalGrams: draft.basis === '100g' ? 100 : Number(draft.servingGrams),
    rows: labelComparisonFields.map(({ key, label }) => ({
      key, label,
      declared: parseDecimal(draft.nutrients[key]) ?? null,
      per100g: product.nutrition[key] ?? null,
    })),
  };
}

export type LabelComparisonSnapshot = NonNullable<ReturnType<typeof createLabelComparisonSnapshot>>;

export function readComparisonPortion(raw: string) {
  const grams = parseDecimal(raw);
  return grams !== undefined && grams >= 1 && grams <= 1000 ? grams : null;
}

const gramFormat = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 2 });

export function formatComparisonGrams(grams: number) {
  return grams > 0 && grams < 0.01 ? '<0.01' : gramFormat.format(grams);
}
