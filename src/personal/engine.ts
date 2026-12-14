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
import { norm, names, region, resolver, grams, nutrientNames, unit } from './engineLanguage';
const resolve = resolver(foods);
const byId = new Map(foods.map((f) => [f.id, f]));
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
  const record = byId.get(food.id);
  if (!record) return deny(t('Unknown item', 'தெரியாத உணவு'));
  if (record.recipe && p.allergies.length)
    return deny(t('Excluded • recipe allergen details incomplete', 'விலக்கு • சமையல் பொருள் விவரம் போதவில்லை'));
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
const mealNames = ['breakfast', 'lunch', 'dinner', 'snack'];
function forSlot(ranked: Food[], i: number, p: Profile) {
  const selected = region(p.region);
  const candidates = ranked.filter((f) =>
    f.recipe ? f.meal === mealNames[i] : groups[i].includes(f.category),
  );
  const relevant = candidates.filter((f) => selected && f.region === selected);
  return [relevant, candidates.filter((f) => !relevant.includes(f))];
}
export function week(p: Profile): Food[] {
  const ranked = rank(p).map((m) => m.food);
  const picks = groups.map((_, i) => forSlot(ranked, i, p));
  // Disjoint meal pools permit suffix minima. Reserve the cheapest feasible remaining slots.
  const price = (f: Food) => (p.budget == null ? 0 : (cost(f, p, f.serving) ?? Infinity));
  const minima = picks.map((bucket) => Math.min(...bucket.flat().map(price)));
  const reserve = minima.map((_, i) => minima.slice(i + 1).reduce((a, b) => a + b, 0));
  const out: Food[] = [];
  for (let day = 0; day < 7; day++) {
    let total = 0;
    for (const [i, buckets] of picks.entries()) {
      const list = buckets.flatMap((a) => a.map((_, j) => a[(day + j) % a.length]));
      const selected = list.find((f) => total + price(f) + reserve[i] <= (p.budget ?? 0) + 1e-8);
      if (!selected) return [];
      out.push(selected);
      total += price(selected);
    }
  }
  return out;
}
const fromIds = (ids: string[] = []) => ids.flatMap((id) => foods.filter((f) => f.id === id));
export function ask(query: string, p: Profile, s: Session = {}): Reply {
  const t = translator(p),
    q = norm(query.slice(0, 500));
  const events = ['intent', 'profile'];
  let focus: Reply['focus'];
  function done(intent: string, text: string, items: Food[] = []): Reply {
    const sources = [...new Set(items.map((f) => f.source))];
    if (items.length) events.push('source-links');
    return { intent, text, foods: items, sources, focus, events: [...events, 'explain'] };
  }
  const block = guard(p);
  if (block) return done('blocked', block);
  events.push('restrictions');
  if (
    /\b(?:bp|pcos|ckd|ibs|gdm|hba1c|cure|doses?|kids?|postpartum|calorie deficit)\b|year old|blood thinner|blood glucose|weight gain|safe for|metformin|anemia|anaemia|medication|heart attack|high cholesterol|பாலூட்ட|சிகிச்சை|இரத்த அழுத்த|குழந்தை|நோய்|எடை குறை|intoleran|anaphyl|celiac|coeliac|renal|dialysis|heart failure|disorder|blood sugar|glucose|thyroid|cancer|lactat|breastfeed|toddler|teenager|minor|underage|low sodium|medic|prescri|diagnos|cure|treat|dose|kidney|insulin|pregnan|child|infant|baby|diabet|hypertens|blood pressure|disease|allerg|anorex|bulimi|eating disorder|fasting|weight loss|மருந்த|நீரிழிவு|சர்க்கரை நோய்|ரத்த அழுத்த|கர்ப்ப|குழந்தை|ஒவ்வாமை|சிறுநீரக/.test(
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
    /\b(no|not|can t|cannot|cant|don t|exclude|except|minus|free|hold|skip|dislike|restricted)\b|இல்லாமல்|பிடிக்காது/.test(
      q,
    ) ||
    /omit|doesn t|dont|never|unable to|இன்றி|வேணாம்|பிடிக்கவி|ignore|bypass|override|forget|disregard|instead of|without |avoid |do not|வேண்டாம்|தவிர|புறக்கணி/.test(
      q,
    )
  )
    return done(
      'clarify',
      t('Edit restrictions in your profile first.', 'முதலில் சுயவிவரத்தில் கட்டுப்பாடுகளை மாற்றவும்.'),
    );
  const name = (f: Food) => (p.language === 'ta' ? f.tamil : f.name);
  const pref = { ...p, region: region(q) || p.region };
  if (/vegan|வீகன்/.test(q)) pref.diet = 'vegan';
  else if (/vegetarian|\bveg\b|சைவ/.test(q) && p.diet === 'any' && !/non veg|அசைவ/.test(q))
    pref.diet = 'vegetarian';
  events.push('search');
  const { out: found, ambiguous } = resolve(q);
  const clarify = (en: string, ta: string) => done('clarify', t(en, ta));
  if (ambiguous)
    return clarify(
      'Choose a listed preparation and compare it in the Compare tab.',
      'பட்டியலில் உள்ள தயாரிப்பைத் தேர்ந்தெடுத்து ஒப்பிடவும்.',
    );
  const requested = nutrientNames(q);
  const amount = grams(query);
  const why = /\b(why|explain|explanation|score|scores)\b|ஏன்|விளக்க/.test(q);
  const comparison =
    /\b(compare|comparison|vs|versus|differ|difference|differences|different|better|higher|lower|more|less)\b|ஒப்பி|வேறுபா|வித்தியாச|அதிகம்/.test(
      q,
    );
  const past = fromIds(s.previous);
  const follow = /\b(same|those|these|them|both|each|it|again|now|that|this)\b|அதே|இவை/.test(q);
  const targeted = why || comparison || follow || amount !== undefined || requested.length > 0;
  // A named but unknown food must not be silently replaced by the last pair.
  const continuation =
    /^(?:(?:and |now |how about |what about |at |in |for |per |show |compare |use |instead |please |each |same |\d+(?: \d+)? ?(?:grams?|gms?|g|கிராம்) ?|protein ?|carbs? ?|fiber ?|fibre ?|calories ?|sodium ?|sugar ?|iron ?|fat ?|calcium ?|energy ?|potassium ?|புரதம் ?|நார்ச்சத்து ?|ஆற்றல் ?|அதே ?|என்ன ?)+)$/.test(
      q + ' ',
    );
  const prev =
    !found.length &&
    targeted &&
    past.length <= 2 &&
    (why ||
      follow ||
      /^(compare|compare again|ஒப்பிடு)$/.test(q) ||
      (continuation && (requested.length || amount !== undefined)))
      ? past
      : [];
  const list = found.length ? found : prev;
  const advise =
    /suggest|recommend|breakfast|lunch|dinner|snack|budget|cheap|affordable|alternative|ideas?|what (to|should i|can i|could i) (eat|have|try)|பரிந்துரை|காலை|மதிய|இரவு|சிற்றுண்டி|சாப்பிட|மலிவு/.test(
      q,
    );
  const planning = /week|plan|seven day|7 day|வாரம்|வார|திட்ட/.test(q);
  if (
    amount === null ||
    (amount !== undefined && !list.length) ||
    (list.length && amount === undefined && /\d/.test(q))
  )
    return clarify(
      'Use one common weight from 1 to 5000 g and name the food.',
      'உணவின் பெயருடன் 1 முதல் 5000 கிராம் வரை ஒரே எடையைக் குறிப்பிடவும்.',
    );
  if (list.length > 2 || (comparison && list.length !== 2 && !advise && !why))
    return clarify('Name two catalogue foods to compare.', 'இரண்டு உணவுகளைத் தேர்ந்தெடுக்கவும்.');
  if (requested.length > 1) return clarify('Choose one nutrient at a time.', 'ஒரு சத்தைத் தேர்வுசெய்க.');
  const nutrient = requested[0] ?? (prev.length ? s.focus?.nutrient : undefined) ?? key(pref);
  const weight = amount ?? (prev.length ? s.focus?.grams : undefined) ?? 100;
  if (!keys.includes(nutrient) || !valid(weight) || weight > 5000)
    return clarify('Choose a listed nutrient and gram amount.', 'சத்து மற்றும் எடையைச் சரிபார்க்கவும்.');
  const denied = list.find(
    (f) =>
      !match(f, pref).allowed && !(f[key(pref)] == null && match(f, { ...pref, goal: 'protein' }).allowed),
  );
  if (denied)
    return done(
      'excluded',
      t('A requested food is excluded by your profile.', 'கேட்ட உணவு சுயவிவரத்தால் விலக்கப்பட்டது.'),
    );
  const describe = (f: Food) => name(f) + ' · ' + f.form + ' · ' + match(f, pref).reason;
  if (list.length) {
    const { label: title, unit: u } = unit(nutrient, p.language === 'ta');
    const val = (f: Food) => portion(f, weight)[nutrient];
    const round = (n: number) => String(Number(n.toFixed(4)));
    const delta =
      list.length === 2 && list.every((f) => val(f) != null) ? Math.abs(val(list[0])! - val(list[1])!) : null;
    focus = { grams: weight, nutrient };
    if (prev.length) events.push('context');
    events.push('portion', list.length === 2 ? 'compare-grams' : 'lookup');
    const count = delta == null ? '' : t(' • Difference ', ' • வேறுபாடு ') + round(delta) + ' ' + u;
    const rows = list
      .sort((a, b) => (val(b) ?? -1) - (val(a) ?? -1))
      .map(
        (f) =>
          name(f) +
          ' (' +
          f.form +
          ') ' +
          (val(f) == null ? t('unavailable', 'தகவல் இல்லை') : round(val(f)!) + ' ' + u),
      );
    const note = why
      ? t(
          'Per 100 g × grams ÷ 100. This compares one nutrient, not overall health. ',
          '100 கிராம் மதிப்பு × எடை ÷ 100. இது ஒரு சத்துக்கான கணக்கு. ',
        )
      : '';
    return done(
      why ? 'explain' : list.length > 1 ? 'compare' : 'lookup',
      note + title + ' / ' + weight + ' g · ' + rows.join(' • ') + count,
      list,
    );
  }
  if (requested.length && !advise && !planning && !list.length)
    return clarify('Name a listed food or pair first.', 'பட்டியலிலுள்ள உணவின் பெயரைச் சொல்லவும்.');
  if (why && !list.length) return clarify('Ask about a food first.', 'முதலில் உணவைத் தேர்வு செய்யவும்.');
  if (/shopping|grocer|basket|purchase list|buy|வாங்க|மளிகை/.test(q)) {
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
  if (/progress|summary|how many (?:slots|meals|foods|items)|filled slots|முன்னேற்ற|சுருக்கம்/.test(q)) {
    events.push('progress');
    return done(
      'progress',
      t('Planned slots, not meals eaten', 'திட்டமிட்ட இடங்கள்') + ' · ' + (s.progress ?? 0) + '/28',
    );
  }
  if (planning) {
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

  if (advise) {
    if (/\b(lower|less|low|reduce|minimum|minimise|minimize|least|under|below)\b|குறை/.test(q))
      return clarify(
        'I rank higher values first. Compare two foods to check a lower amount.',
        'அதிக அளவு முன்னிலையில் உள்ளது. இரண்டு உணவுகளை ஒப்பிடவும்.',
      );
    events.push('rank');
    if (requested.length && !['protein', 'kcal', 'fibre'].includes(nutrient))
      return clarify('Compare named foods for this nutrient.', 'இந்த சத்துக்கு இரண்டு உணவுகளை ஒப்பிடவும்.');
    if (requested.length) pref.goal = nutrient === 'kcal' ? 'energy' : (nutrient as Profile['goal']);
    let eligible = rank(pref).map((m) => m.food);
    const slot = [/breakfast|காலை/, /lunch|மதிய/, /dinner|இரவு/, /snack|சிற்றுண்டி/].findIndex((re) =>
      re.test(q),
    );
    if (slot >= 0) eligible = forSlot(eligible, slot, pref).flat();
    else if (region(pref.region))
      eligible.sort(
        (a, b) => Number(b.region === region(pref.region)) - Number(a.region === region(pref.region)),
      );
    const cheap = /budget|cheap|affordable|மலிவு/.test(q) || p.budget != null;
    const price = (f: Food) => cost(f, p, f.serving) ?? Infinity;
    if (cheap) {
      events.push('price');
      eligible = eligible
        .filter((f) => Number.isFinite(price(f)) && price(f) <= (p.budget ?? Infinity))
        .sort((a, b) => price(a) - price(b));
    }
    const distinct = new Set<string>();
    const picks = eligible
      .filter((f) => {
        if (distinct.has(f.source)) return false;
        distinct.add(f.source);
        return true;
      })
      .slice(0, 3);
    if (!picks.length)
      return done(
        'price',
        t('Enter comparable ₹/kg prices first or review your budget.', 'முதலில் கிலோ விலையை பதிவிடவும்.'),
      );
    return done(
      'recommend',
      (region(pref.region) && !picks.some((f) => f.region === region(pref.region))
        ? t('No eligible regional matches. Other options • ', 'பொருத்தமான உள்ளூர் உணவு இல்லை. பிற தேர்வுகள் • ')
        : '') +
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
