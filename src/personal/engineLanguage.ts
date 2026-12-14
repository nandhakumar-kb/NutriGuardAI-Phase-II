import type { Food, Nutrients } from './contract';

export const norm = (s: string) =>
  s
    .normalize('NFC')
    .toLowerCase()
    .replace(/[^\p{L}\p{M}\p{N}]+/gu, ' ')
    .trim();
export const names = (f: Food) => [f.id, f.name, f.tamil, ...f.aliases].map(norm).filter(Boolean);

type Entry = [keyof Nutrients, RegExp, string, string, 'g' | 'mg' | 'kcal'];
const values: Entry[] = [
  ['kcal', /calorie|kcal|energy|கலோரி|ஆற்றல்/, 'Energy', 'ஆற்றல்', 'kcal'],
  ['protein', /protein|புரத/, 'Protein', 'புரதம்', 'g'],
  ['carbs', /carb|மாவுச்சத்து/, 'Carbs', 'மாவுச்சத்து', 'g'],
  ['fibre', /fib(er|re)|நார்ச்|நார்/, 'Fibre', 'நார்ச்சத்து', 'g'],
  ['saturatedFat', /saturated fat|நிறைவுற்ற கொழுப்பு/, 'Saturated fat', 'நிறைவுற்ற கொழுப்பு', 'g'],
  ['addedSugar', /added sugar|சேர்க்கப்பட்ட சர்க்கரை/, 'Added sugar', 'சேர்க்கப்பட்ட சர்க்கரை', 'g'],
  ['sugar', /sugar|சர்க்கரை/, 'Total sugar', 'மொத்த சர்க்கரை', 'g'],
  ['fat', /\bfat|கொழுப்பு/, 'Fat', 'கொழுப்பு', 'g'],
  ['sodium', /sodium|சோடிய/, 'Sodium', 'சோடியம்', 'mg'],
  ['potassium', /potassium|பொட்டாசி/, 'Potassium', 'பொட்டாசியம்', 'mg'],
  ['calcium', /calcium|கால்சி/, 'Calcium', 'கால்சியம்', 'mg'],
  ['iron', /\biron\b|இரும்பு/, 'Iron', 'இரும்பு', 'mg'],
  ['vitaminC', /vitamin c|வைட்டமின் சி/, 'Vitamin C', 'வைட்டமின் சி', 'mg'],
];
export function nutrientNames(q: string) {
  const out: (keyof Nutrients)[] = [];
  for (const [key, pattern] of values)
    if (pattern.test(q)) {
      out.push(key);
      q = q.replace(pattern, '');
    }
  return out;
}
export function unit(key: keyof Nutrients, tamil: boolean) {
  const entry = values.find((x) => x[0] === key)!;
  return { label: entry[tamil ? 3 : 2], unit: entry[4] };
}

// Exactly one common edible mass. Never infer a cup weight or collapse different quantities.
export function grams(text: string): number | undefined | null {
  const clean = text.normalize('NFC').toLowerCase();
  if (
    /\d\s*(?:kg|ml|cups?|tbsp|servings?|pieces?|oz|கிலோ|மிலி)|\d[\d.]*\s*[/,–-]\s*\d|\b(?:cup|cups|handful|bowl|spoon|pieces?|slices?|servings?)\b/.test(
      clean,
    )
  )
    return null;
  const pattern = /([+-]?\d*\.?\d+)\s*(?:grams?\b|gms?\b|g\b|கிராம்|கி\b)/g;
  const found = Array.from(clean.matchAll(pattern), (m) => Number(m[1]));
  if (!found.length) return undefined;
  return found.every((n) => n === found[0] && n >= 1 && n <= 5000) && !/[\d]/.test(clean.replace(pattern, ''))
    ? found[0]
    : null;
}

export function region(text: string | undefined) {
  const s = norm(text ?? '');
  if (/tamil|south|kerala|karnataka|andhra|telangana|chennai|தமிழ்|தென்/.test(s)) return 'South India';
  if (/north|punjab|delhi|வட இ|வடஇந்திய/.test(s)) return 'North India';
  if (/west india|western india|maharashtra|mumbai|gujarat|மேற்கு/.test(s)) return 'West India';
  return '';
}

// Prefer the longest exact phrase, e.g. "egg biryani" rather than "egg".
// Ambiguous preparations default to the labelled home entry unless specified.
export function resolver(items: Food[]) {
  const index = new Map<string, Food[]>();
  let longest = 1;
  for (const f of items)
    for (const alias of new Set(names(f))) {
      const matches = index.get(alias) ?? [];
      matches.push(f);
      index.set(alias, matches);
      longest = Math.max(longest, alias.split(' ').length);
    }
  return (query: string) => {
    const tokens = query.split(' ');
    const out: Food[] = [];
    // Do not strip an unsupported cultivar or preparation from a known ingredient.
    let ambiguous = /\b(?:brown|red|black|wild|uncooked|raw|fried|basmati|parboiled) rice\b|பழுப்பு அரிசி|\b(?:almond|oat|soy|coconut|skim|skimmed) milk\b/.test(query);

    for (let i = 0; i < tokens.length;) {
      let width = Math.min(longest, tokens.length - i);
      for (; width > 0; width--) {
        const alias = tokens.slice(i, i + width).join(' ');
        const options = index.get(alias);
        if (!options) continue;
        const style = tokens.slice(i, i + width).find((v) => ['home', 'restaurant', 'dhaba'].includes(v));
        const item = options.find((f) => !f.recipe) ?? options.find((f) => f.variant === (style ?? 'home'));
        if (!item) {
          ambiguous = true;
          break;
        }
        if (!out.includes(item)) out.push(item);
        break;
      }
      if (!width && ['restaurant', 'home', 'dhaba', 'உணவகம்', 'தாபா', 'வீடு'].includes(tokens[i]))
        ambiguous = true;
      i += width || 1;
    }
    return { out, ambiguous };
  };
}
