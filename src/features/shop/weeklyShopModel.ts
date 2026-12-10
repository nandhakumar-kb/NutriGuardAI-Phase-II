export const foods = {
  oats: { name: 'Oats', unit: 'g', group: 'Grains' },
  rice: { name: 'Rice', unit: 'g', group: 'Grains' },
  atta: { name: 'Whole-wheat atta', unit: 'g', group: 'Grains' },
  moong: { name: 'Moong dal', unit: 'g', group: 'Pulses & eggs' },
  chana: { name: 'Chickpeas', unit: 'g', group: 'Pulses & eggs' },
  egg: { name: 'Eggs', unit: 'pcs', group: 'Pulses & eggs' },
  soyYogurt: { name: 'Plain unsweetened soy yogurt', unit: 'g', group: 'Plant-based alternative' },
  curd: { name: 'Plain curd', unit: 'g', group: 'Dairy' },
  banana: { name: 'Bananas', unit: 'g', group: 'Fruit' },
  guava: { name: 'Guavas', unit: 'g', group: 'Fruit' },
  carrot: { name: 'Carrots', unit: 'g', group: 'Vegetables' },
  spinach: { name: 'Spinach', unit: 'g', group: 'Vegetables' },
  cucumber: { name: 'Cucumbers', unit: 'g', group: 'Vegetables' },
  tomato: { name: 'Tomatoes', unit: 'g', group: 'Vegetables' },
  onion: { name: 'Onions', unit: 'g', group: 'Vegetables' },
} as const;

export type FoodKey = keyof typeof foods;
export type Meal = { title: string; ingredients: Partial<Record<FoodKey, number>> };
const meal = (title: string, ingredients: Meal['ingredients']): Meal => ({ title, ingredients });

const oats = meal('Banana-curd oats', { oats: 65, banana: 120, curd: 150 });
const chilla = meal('Moong chilla with tomato and curd', { moong: 80, tomato: 80, onion: 40, curd: 100 });
const eggRoti = meal('Egg and tomato roti', { egg: 2, tomato: 80, onion: 40, atta: 85 });
const curdBowl = meal('Guava, curd and toasted oats', { guava: 140, curd: 175, oats: 60 });
const khichdi = meal('Carrot and spinach khichdi with curd', { rice: 85, moong: 55, carrot: 100, spinach: 70, curd: 120 });
const chanaRice = meal('Chana rice bowl with cucumber', { rice: 85, chana: 75, cucumber: 120, tomato: 100, onion: 50 });
const greensRoti = meal('Spinach dal, rotis and carrot sticks', { moong: 75, spinach: 120, atta: 100, carrot: 90 });
const chanaRoti = meal('Tomato-chana masala with rotis', { chana: 85, tomato: 140, onion: 70, atta: 100, cucumber: 100 });
const eggRice = meal('Egg and vegetable rice bowl with curd', { egg: 2, rice: 85, carrot: 90, spinach: 65, curd: 120 });
const dalRice = meal('Moong dal, rice and cucumber-curd bowl', { moong: 75, rice: 85, cucumber: 110, curd: 120, tomato: 90 });
const snackA = meal('Guava and plain curd', { guava: 140, curd: 120 });
const snackB = meal('Carrot sticks and cooked chickpeas', { carrot: 100, chana: 45 });
const snackC = meal('Banana and plain curd', { banana: 120, curd: 120 });
const snackD = meal('Cucumber and curd dip', { cucumber: 125, curd: 130 });

export const mealNames = ['Breakfast', 'Lunch', 'Snack', 'Dinner'] as const;
export const weekdays = ['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'] as const;

export type MealPreference = 'veg' | 'eggs' | 'vegan';

export function planWeek(preference: MealPreference): readonly (readonly Meal[])[] {
  const withEggs = preference === 'eggs';
  const plan = [
    [oats, chanaRice, snackA, greensRoti],
    [chilla, khichdi, snackC, chanaRoti],
    [withEggs ? eggRoti : chilla, dalRice, snackB, khichdi],
    [curdBowl, chanaRoti, snackD, greensRoti],
    [oats, greensRoti, snackA, withEggs ? eggRice : khichdi],
    [chilla, chanaRice, snackB, dalRice],
    [withEggs ? eggRoti : curdBowl, khichdi, snackC, chanaRoti],
  ];
  if (preference !== 'vegan') return plan;
  return plan.map(day => day.map(item => {
    const { curd, ...ingredients } = item.ingredients;
    return curd === undefined ? item : {
      title: item.title.replace(/curd/g, 'soy yogurt'),
      ingredients: { ...ingredients, soyYogurt: curd },
    };
  }));
}

export function weeklyBasket(plan: readonly (readonly Meal[])[], people: number): { key: FoodKey; amount: number }[] {
  if (!Number.isInteger(people) || people < 1 || people > 6) return [];
  const amounts: Partial<Record<FoodKey, number>> = {};
  for (const day of plan) for (const item of day) for (const [key, amount] of Object.entries(item.ingredients) as [FoodKey, number][]) {
    amounts[key] = (amounts[key] ?? 0) + amount * people;
  }
  return (Object.keys(foods) as FoodKey[]).filter(key => amounts[key]).map(key => ({ key, amount: amounts[key]! }));
}

export type Quote = { qty: string; price: string };
export type Quotes = Partial<Record<FoodKey, Quote>>;
export function checkedNumber(value: string) {
  if (!/^\d+(\.\d{1,2})?$/.test(value.trim())) return null;
  const n = Number(value);
  return Number.isFinite(n) && n >= 0 && n <= 100_000 ? n : null;
}

export function packCost(amount: number, quote: Quote | undefined, unit: 'g' | 'pcs') {
  if (!quote) return null;
  const qty = checkedNumber(quote.qty);
  const price = checkedNumber(quote.price);
  if (qty === null || qty < 1 || price === null || (unit === 'pcs' && !Number.isInteger(qty))) return null;
  const packs = Math.ceil(amount / qty);
  return { packs, cost: packs * Math.round(price * 100) / 100 };
}

export function basketTotal(basket: ReturnType<typeof weeklyBasket>, quotes: Quotes, fee: string) {
  const costs = basket.map(({ key, amount }) => packCost(amount, quotes[key], foods[key].unit));
  const subtotal = costs.reduce((sum, item) => sum + (item ? Math.round(item.cost * 100) : 0), 0);
  const priced = costs.filter(cost => cost !== null).length;
  const delivery = checkedNumber(fee);
  return { subtotal: subtotal / 100, priced, total: priced === costs.length && delivery !== null ? (subtotal + Math.round(delivery * 100)) / 100 : null };
}
