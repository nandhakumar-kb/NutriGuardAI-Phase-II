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
export type FruitChoice = 'standard' | 'banana';

export function planWeek(preference: MealPreference, fruit: FruitChoice = 'standard'): readonly (readonly Meal[])[] {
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
  if (preference !== 'vegan' && fruit === 'standard') return plan;
  return plan.map(day => day.map(item => {
    let title = item.title;
    const ingredients = { ...item.ingredients };
    if (preference === 'vegan' && ingredients.curd !== undefined) {
      ingredients.soyYogurt = ingredients.curd;
      delete ingredients.curd;
      title = title.replace(/curd/g, 'soy yogurt');
    }
    if (fruit === 'banana' && ingredients.guava !== undefined) {
      ingredients.banana = (ingredients.banana ?? 0) + ingredients.guava;
      delete ingredients.guava;
      title = title.replace(/Guava|guava/g, word => word === 'Guava' ? 'Banana' : 'banana');
    }
    return { title, ingredients };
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

export type PortionScale = 0.75 | 1 | 1.25;

// Voluntary recipe multiplier, not an energy target or a weight prediction.
export function scaleWeek(plan: readonly (readonly Meal[])[], factor: PortionScale): readonly (readonly Meal[])[] {
  if (factor === 1) return plan;
  return plan.map(day=>day.map(meal=>({
    ...meal,
    ingredients: Object.fromEntries((Object.entries(meal.ingredients) as [FoodKey, number][]).map(([key,n])=>
      [key, foods[key].unit === 'pcs' ? Math.ceil(n*factor) : Math.round(n*factor*100)/100])),
  })));
}

export function shoppingFit(amount: number, used: number, budgetCovered: boolean | null) {
  if (budgetCovered === null || !Number.isFinite(amount) || !Number.isFinite(used) || amount <= 0 || used < 0 || used > amount) return null;
  const pantry = Math.round(25*used/amount);
  const budget = budgetCovered ? 35 : 0;
  return { total: 40+budget+pantry, plan:40, budget, pantry };
}

export type Quote = { qty: string; price: string };
export type Quotes = Partial<Record<FoodKey, Quote>>;
export type Pantry = Partial<Record<FoodKey, string>>;
export function checkedNumber(value: string) {
  if (!/^\d+(\.\d{1,2})?$/.test(value.trim())) return null;
  const n = Number(value);
  return Number.isFinite(n) && n >= 0 && n <= 100_000 ? n : null;
}

export function pantryBalance(basket: ReturnType<typeof weeklyBasket>, pantry: Pantry) {
  return basket.map(({ key, amount }) => {
    const input = pantry[key] ?? '';
    const quantity = input.trim() ? checkedNumber(input) : 0;
    const invalid = quantity === null || (foods[key].unit === 'pcs' && !Number.isInteger(quantity));
    const available = invalid ? 0 : quantity!;
    const used = Math.min(amount, available);
    const toHundredth = (value: number) => Math.round(value * 100) / 100;
    return { key, amount, used, invalid, remaining: toHundredth(amount - used), surplus: toHundredth(available - used) };
  });
}

export function shoppingNeeds(balance: ReturnType<typeof pantryBalance>) {
  return balance.filter(row => row.remaining > 0).map(row => ({ key: row.key, amount: row.remaining }));
}

export function packCost(amount: number, quote: Quote | undefined, unit: 'g' | 'pcs') {
  if (!quote || !Number.isFinite(amount) || amount <= 0 || (unit === 'pcs' && !Number.isInteger(amount))) return null;
  const qty = checkedNumber(quote.qty);
  const price = checkedNumber(quote.price);
  if (qty === null || qty < 1 || price === null || (unit === 'pcs' && !Number.isInteger(qty))) return null;
  const neededHundredths = Math.round(amount * 100);
  const sizeHundredths = Math.round(qty * 100);
  const packs = Math.ceil(neededHundredths / sizeHundredths);
  return { packs, cost: packs * Math.round(price * 100) / 100, leftover: (packs * sizeHundredths - neededHundredths) / 100 };
}

export function basketTotal(basket: ReturnType<typeof weeklyBasket>, quotes: Quotes, fee: string) {
  if (!basket.length) return { subtotal: 0, priced: 0, total: 0 };
  const costs = basket.map(({ key, amount }) => packCost(amount, quotes[key], foods[key].unit));
  const subtotal = costs.reduce((sum, item) => sum + (item ? Math.round(item.cost * 100) : 0), 0);
  const priced = costs.filter(cost => cost !== null).length;
  const delivery = checkedNumber(fee);
  return { subtotal: subtotal / 100, priced, total: priced === costs.length && delivery !== null ? (subtotal + Math.round(delivery * 100)) / 100 : null };
}

export type BudgetOption = { fruit: FruitChoice; store: 0 | 1; total: number };

export function budgetOptions(preference: MealPreference, people: number, pantry: Pantry, quotes: [Quotes, Quotes], fees: string[], factor: PortionScale = 1) {
  const options: BudgetOption[] = [];
  for (const fruit of ['standard', 'banana'] as const) {
    const rows = pantryBalance(weeklyBasket(scaleWeek(planWeek(preference, fruit), factor), people), pantry);
    if (!rows.length || rows.some(row => row.invalid)) continue;
    const shopping = shoppingNeeds(rows);
    for (const store of [0, 1] as const) {
      const total = basketTotal(shopping, quotes[store], fees[store] ?? '').total;
      if (total !== null) options.push({ fruit, store, total });
    }
  }
  return options.sort((a, b) => a.total - b.total);
}

// Fictional prices for an opt-in, offline classroom walkthrough.
export function weeklyShopExample() {
  const a: Quotes = { oats:{qty:'500',price:'70'}, rice:{qty:'500',price:'45'}, atta:{qty:'500',price:'32'},
    moong:{qty:'500',price:'74'}, chana:{qty:'500',price:'56'}, curd:{qty:'500',price:'45'},
    banana:{qty:'500',price:'30'}, guava:{qty:'500',price:'60'}, carrot:{qty:'500',price:'31'},
    spinach:{qty:'250',price:'19'}, cucumber:{qty:'500',price:'26'}, tomato:{qty:'500',price:'28'},
    onion:{qty:'500',price:'26'}, egg:{qty:'6',price:'56'}, soyYogurt:{qty:'500',price:'72'} };
  const b: Quotes = Object.fromEntries(Object.entries(a).map(([key,q]) => [key,{qty:q.qty,price:String(Number(q.price)+4)}]));
  const pantry: Pantry = { rice:'250', atta:'300', tomato:'300' };
  const quotes: [Quotes, Quotes] = [a,b];
  return { pantry, quotes, fees:['0','19'], names:['Example Store A','Example Store B'], budget:'950' };
}
