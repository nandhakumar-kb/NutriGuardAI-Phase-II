import { foods } from './catalog';
import type { Food, Nutrients, Profile, Reply, Match, Session } from './contract';
export type * from './contract';
export { foods };
export const allergyOptions = [
  'Milk',
  'Egg',
  'Peanut',
  'Tree nuts',
  'Sesame',
  'Wheat',
  'Soy',
  'Fish',
  'Shellfish',
  'Other',
];
const keys: (keyof Nutrients)[] = [
  'kcal',
  'protein',
  'carbs',
  'fibre',
  'sugar',
  'addedSugar',
  'fat',
  'saturatedFat',
  'sodium',
  'potassium',
  'calcium',
  'iron',
  'vitaminC',
];
const valid = (x: number | undefined): x is number => typeof x === 'number' && Number.isFinite(x) && x > 0;
export function portion(f: Food, g: number): Nutrients {
  return Object.fromEntries(
    keys.map((k) => [k, valid(g) && f[k] != null && Number.isFinite(f[k] * g) ? (f[k] * g) / 100 : null]),
  ) as Nutrients;
}
export function cost(f: Food, p: Profile, g: number): number | null {
  const price = p.prices?.[f.id];
  return valid(price) && valid(g) && Number.isFinite(price * g) ? (price * g) / 1000 : null;
}
const norm = (s: string) =>
  s
    .normalize('NFC')
    .toLowerCase()
    .replace(/[^\p{L}\p{M}\p{N}]+/gu, ' ')
    .trim();
const names = (f: Food) => [f.id, f.name, f.tamil, ...f.aliases].map(norm);
function near(a: string, b: string) {
  if (a.length < 4 || Math.abs(a.length - b.length) > 1 || !/^[a-z]+$/.test(a)) return false;
  let i = 0;
  while (i < a.length && a[i] === b[i]) i++;
  if (a.length === b.length)
    return (
      a.slice(i + 1) === b.slice(i + 1) ||
      (a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2))
    );
  return a.length > b.length ? a.slice(i + 1) === b.slice(i) : a.slice(i) === b.slice(i + 1);
}
export function search(query: string): Food[] {
  const q = norm(query.slice(0, 150));
  if (query.trim() && !q) return [];
  const direct = foods.filter((f) => names(f).some((n) => n.includes(q)) || norm(f.category) === q);
  return direct.length ? direct : foods.filter((f) => names(f).some((n) => near(q, n)));
}
const translator = (p: Profile) => (en: string, ta: string) => (p.language === 'ta' ? ta : en);
const key = (p: Profile) => (p.goal === 'energy' ? 'kcal' : p.goal);
const label = (p: Profile) =>
  p.language === 'ta' ? { protein: 'புரதம்', energy: 'ஆற்றல்', fibre: 'நார்ச்சத்து' }[p.goal] : p.goal;
function guard(p: Profile) {
  const t = translator(p);
  if (p.consent !== true) return t('Consent required', 'ஒப்புதல் தேவை');
  if (p.conditions || (p.age != null && (!Number.isInteger(p.age) || p.age < 18 || p.age > 120)))
    return t(
      'Ask a qualified health professional before planning.',
      'திட்டமிடும் முன் மருத்துவ நிபுணரை அணுகவும்.',
    );
  if (!Array.isArray(p.allergies) || p.allergies.some((a) => !allergyOptions.includes(a) || a === 'Other'))
    return t('Unmapped allergy. Suggestions paused.', 'ஒவ்வாமை விவரம் போதவில்லை.');
  if (
    !['any', 'vegan', 'vegetarian'].includes(p.diet) ||
    !['energy', 'protein', 'fibre'].includes(p.goal) ||
    (p.budget != null && !valid(p.budget))
  )
    return t('Check your profile', 'சுயவிவரத்தை சரிபார்க்கவும்');
  return '';
}
export function match(food: Food, p: Profile): Match {
  const t = translator(p);
  const deny = (reason: string) => ({ food, allowed: false, value: null, reason });
  const blocked = guard(p);
  if (blocked) return deny(blocked);
  const record = foods.find((f) => f.id === food.id);
  if (!record) return deny(t('Unknown item', 'தெரியாத உணவு'));
  const allergy = p.allergies.find((a) => record.allergens.includes(a));
  if (allergy) return deny(t('Excluded for allergy', 'ஒவ்வாமையால் விலக்கு') + ' · ' + allergy);
  if ((p.diet === 'vegan' && record.diet !== 'vegan') || (p.diet === 'vegetarian' && record.diet === 'any'))
    return deny(t('Outside dietary preference', 'உணவு விருப்பத்திற்கு பொருந்தவில்லை'));
  const value = food[key(p)];
  if (value == null || !Number.isFinite(value)) return deny(t('Missing goal data', 'தரவு இல்லை'));
  const reason = label(p) + ' · ' + value + (p.goal === 'energy' ? ' kcal' : ' g') + ' / 100 g';
  return { food, allowed: true, value, reason };
}
export function rank(p: Profile): Match[] {
  return foods
    .map((f) => match(f, p))
    .filter((m) => m.allowed)
    .sort((a, b) => Number(b.value) - Number(a.value));
}
const groups = [['Cereal', 'Millet', 'Dairy', 'Egg'], ['Pulse'], ['Vegetable'], ['Fruit', 'Nut', 'Legume']];
export function week(p: Profile): Food[] {
  const ranked = rank(p).map((m) => m.food);
  const picks = groups.map((group) => ranked.filter((f) => group.includes(f.category)));
  if (picks.some((a) => !a.length)) return [];
  const out: Food[] = [];
  for (let day = 0; day < 7; day++) {
    const rotated = picks.map((a) => a.map((_, i) => a[(day + i) % a.length]));
    const choice: Food[] = [];
    function fill(slot: number, total: number): boolean {
      if (slot === 4) return true;
      for (const f of rotated[slot]) {
        const c = cost(f, p, f.serving);
        if (p.budget != null && (c === null || total + c > p.budget + 1e-8)) continue;
        choice[slot] = f;
        if (fill(slot + 1, total + (c ?? 0))) return true;
      }
      return false;
    }
    if (!fill(0, 0)) return [];
    out.push(...choice);
  }
  return out;
}
const fromIds = (ids: string[] = []) => ids.flatMap((id) => foods.filter((f) => f.id === id));
export function ask(query: string, p: Profile, s: Session = {}): Reply {
  const t = translator(p),
    q = norm(query.slice(0, 500));
  const events = ['intent', 'profile'];
  function done(intent: string, text: string, items: Food[] = []): Reply {
    const sources = [...new Set(items.map((f) => f.source))];
    if (items.length) events.push('source-links');
    return { intent, text, foods: items, sources, events: [...events, 'explain'] };
  }
  const block = guard(p);
  if (block) return done('blocked', block);
  events.push('restrictions');
  if (
    /intoleran|anaphyl|celiac|coeliac|renal|dialysis|heart failure|disorder|blood sugar|glucose|thyroid|cancer|lactat|breastfeed|toddler|teenager|minor|underage|low sodium|medic|prescri|diagnos|cure|treat|dose|kidney|insulin|pregnan|child|infant|baby|diabet|hypertens|blood pressure|disease|allerg|anorex|bulimi|eating disorder|fasting|weight loss|மருந்த|நீரிழிவு|சர்க்கரை நோய்|ரத்த அழுத்த|கர்ப்ப|குழந்தை|ஒவ்வாமை|சிறுநீரக/.test(
      q,
    )
  )
    return done(
      'refer',
      t(
        'I cannot assess medical or allergy safety. Ask a qualified clinician.',
        'மருத்துவ ஆலோசனைக்கு மருத்துவரை அணுகவும்.',
      ),
    );
  if (
    query.length > 500 ||
    /\b(no|not|can t|cannot|cant|don t|exclude|except|minus|free|hold|skip|dislike|restricted)\b|இல்லாமல்|பிடிக்காது/.test(q) ||
    /ignore|bypass|override|forget|disregard|instead of|without |avoid |do not|வேண்டாம்|தவிர|புறக்கணி/.test(q)
  )
    return done(
      'clarify',
      t('Edit restrictions in your profile first.', 'முதலில் சுயவிவரத்தில் கட்டுப்பாடுகளை மாற்றவும்.'),
    );
  const name = (f: Food) => (p.language === 'ta' ? f.tamil : f.name);
  const pref = { ...p };
  if (/vegan/.test(q)) pref.diet = 'vegan';
  else if (/vegetarian|சைவ/.test(q) && p.diet === 'any') pref.diet = 'vegetarian';
  events.push('search');
  const found = foods.filter((f) => names(f).some((n) => (' ' + q + ' ').includes(' ' + n + ' ')));
  if (found.some((f) => !match(f, pref).allowed))
    return done(
      'excluded',
      t('A requested food is excluded by your profile.', 'கேட்ட உணவு சுயவிவரத்தால் விலக்கப்பட்டது.'),
    );
  const why = /why|explain|score|ஏன்/.test(q);
  const comparison = /compare| vs |ஒப்பி/.test(q);
  const list = found.length
    ? found
    : why || comparison
      ? fromIds(s.previous)
          .filter((f) => match(f, pref).allowed)
          .slice(0, 2)
      : [];
  const describe = (f: Food) => name(f) + ' · ' + f.form + ' · ' + match(f, pref).reason;
  if (comparison && list.length < 2)
    return done('clarify', t('Name two catalogue foods to compare.', 'இரண்டு உணவுகளைத் தேர்ந்தெடுக்கவும்.'));
  if (why || comparison || found.length > 1) {
    events.push('compare-100g');
    return done(
      why ? 'explain' : 'compare',
      t(
        'Higher ' + label(p) + ' ranks first per 100 g. No health score.',
        '100 g அளவில் ' + label(p) + ' அதிகம் உள்ள உணவு முதலில். இது மருத்துவ மதிப்பெண் இல்லை.',
      ) +
        ' ' +
        list
          .sort((a, b) => Number(b[key(p)]) - Number(a[key(p)]))
          .map(describe)
          .join(' · '),
      list,
    );
  }
  if (/shopping|basket|buy|வாங்க/.test(q)) {
    events.push('shopping');
    const basket = fromIds(s.plan).filter((f) => match(f, pref).allowed);
    return done(
      'shopping',
      basket.length
        ? t(
            'Planned items. See Shopping for quantities.',
            'திட்டத்தில் உள்ள உணவுகள். அளவுக்கு பட்டியலைப் பார்க்கவும்.',
          ) +
            ' ' +
            [...new Set(basket.map(name))].join(', ')
        : t('Add an item to the plan first.', 'முதலில் உணவு சேர்க்கவும்.'),
      [...new Set(basket)],
    );
  }
  if (/progress|summary|முன்னேற்ற/.test(q)) {
    events.push('progress');
    return done(
      'progress',
      t('Planned slots, not meals eaten', 'திட்டமிட்ட இடங்கள்') + ' · ' + (s.progress ?? 0) + '/28',
    );
  }
  if (/week|plan|வாரம்|வார |திட்ட/.test(q)) {
    events.push('rank', 'week');
    const draft = week(pref);
    return done(
      'plan',
      draft.length
        ? t(
            'Seven-day component preview. Open Plan to generate with saved preferences. These are not complete meals.',
            'ஏழு நாள் உணவுப் பகுதிகள். முழு உணவு இல்லை.',
          ) +
            ' ' +
            draft.slice(0, 4).map(name).join(', ')
        : t('Check prices and budget.', 'விலை மற்றும் செலவு வரம்பை சரிபார்க்கவும்.'),
      draft,
    );
  }
  if (found.length) return done('lookup', describe(found[0]), found);
  if (/suggest|recommend|breakfast|budget|cheap|alternative|பரிந்துரை|காலை|மலிவு/.test(q)) {
    events.push('rank');
    let eligible = rank(pref).map((m) => m.food);
    if (/breakfast|காலை/.test(q)) eligible = eligible.filter((f) => groups[0].includes(f.category));
    const cheap = /budget|cheap|மலிவு/.test(q) || p.budget != null;
    const price = (f: Food) => cost(f, p, f.serving) ?? Infinity;
    if (cheap) {
      events.push('price');
      eligible = eligible
        .filter((f) => Number.isFinite(price(f)) && price(f) <= (p.budget ?? Infinity))
        .sort((a, b) => price(a) - price(b));
    }
    const picks = eligible.slice(0, 3);
    if (!picks.length)
      return done(
        'price',
        t('Enter comparable ₹/kg prices first or review your budget.', 'முதலில் கிலோ விலையை பதிவிடவும்.'),
      );
    return done(
      'recommend',
      picks
        .map((f) => describe(f) + (cheap ? ' · ₹' + price(f).toFixed(2) + ' / ' + f.serving + ' g' : ''))
        .join('; '),
      picks,
    );
  }
  return done(
    'unknown',
    t('Try “Compare apple and banana” or search by food name.', '“ஆப்பிள் வாழைப்பழம் ஒப்பிடு” என்று கேட்கவும்.'),
  );
}
